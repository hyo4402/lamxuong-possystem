/**
 * DASHBOARD BÁO CÁO (trang web) — dùng chung logic tính của Report.gs (computeReport_)
 * Link: <link web app>?page=baocao
 * Quyền xem: chủ sheet / người có quyền sửa sheet, HOẶC nhập đúng ma_pin_chu (tab CauHinh).
 * Số liệu đọc trực tiếp từ Sheet mỗi lần mở / bấm Làm mới → luôn mới nhất.
 */

const SEG_RULE = {
  'VIP': 'Từ 3 đơn, hoặc nhóm chi tiêu cao nhất',
  'Trung thành': '2 đơn trở lên, mua trong 90 ngày',
  'Khách mới': '1 đơn trong 60 ngày gần đây',
  'Có nguy cơ rời bỏ': '2 đơn trở lên, quá 90 ngày chưa mua',
  'Mua 1 lần, đã lâu': '1 đơn, hơn 60 ngày'
};
const LOW_STOCK = 3;   // tồn kho <= số này thì cảnh báo

function dashPage_() {
  const t = HtmlService.createTemplateFromFile('Dashboardreport');
  let init;
  try {
    const ss = ss_();
    if (isEditor_(ss)) {
      const now = new Date();
      const to = Utilities.formatDate(now, TZ, 'yyyy-MM-dd');
      init = { data: dashData_(to.slice(0, 8) + '01', to) };
    } else init = { needPin: true, noPin: !String(config_(ss).ma_pin_chu || '').trim() };
  } catch (e) { init = { error: e.message }; }
  t.init = safeJson_(init);
  return t.evaluate().setTitle('Báo cáo kinh doanh')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

function showDashLink() {
  const ui = SpreadsheetApp.getUi();
  const url = ScriptApp.getService().getUrl();
  if (!url) { ui.alert('Chưa có link', 'Cần triển khai web app trước (giống trang nhân viên).', ui.ButtonSet.OK); return; }
  const link = url + '?page=baocao';
  const pin = String(config_(ss_()).ma_pin_chu || '').trim();
  const html = HtmlService.createHtmlOutput(
    '<div style="font:14px system-ui;line-height:1.5">' +
    '<p><a href="' + link + '" target="_blank" style="font-weight:600;color:#2f5d4e">Mở dashboard ↗</a></p>' +
    '<p style="word-break:break-all;color:#555">' + link + '</p>' +
    '<p>' + (pin ? 'Người không có quyền sửa sheet cần nhập <b>ma_pin_chu</b>.' :
      'Chỉ chủ sheet / người có quyền sửa xem được. Muốn mở trên điện thoại bằng tài khoản khác: điền <b>ma_pin_chu</b> ở tab CauHinh.') + '</p>' +
    '<p style="color:#555">Lưu ý: sau khi dán code mới phải <b>Triển khai → Quản lý → Sửa → Phiên bản mới</b> thì link mới chạy.</p></div>'
  ).setWidth(460).setHeight(250);
  ui.showModalDialog(html, 'Dashboard báo cáo');
}

function guardOwner_(pin) {
  const ss = ss_();
  if (isEditor_(ss)) return;
  const cfg = config_(ss);
  const need = String(cfg.ma_pin_chu || '').trim();
  if (!need) throw new Error('Chưa đặt ma_pin_chu ở tab CauHinh');
  if (need === String(cfg.ma_pin || '').trim()) throw new Error('ma_pin_chu đang trùng PIN nhân viên, hãy đổi khác');
  if (String(pin || '').trim() !== need) throw new Error('Sai mã PIN');
}

/** API cho trang dashboard. from/to: 'yyyy-MM-dd' */
function getDashboard(from, to, pin) {
  guardOwner_(pin);
  return dashData_(from, to);
}

function dashData_(fromStr, toStr) {
  const parse = function (s) {
    const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) throw new Error('Ngày không hợp lệ: ' + s);
    return Utilities.parseDate(s + ' 12:00', TZ, 'yyyy-MM-dd HH:mm');   // giữa trưa: tránh lệch ngày do múi giờ
  };
  let from = parse(fromStr), to = parse(toStr);
  if (from > to) { const t = from; from = to; to = t; }

  const ss = ss_();
  const now = new Date();
  const data = rpLoad_(ss);
  const R = computeReport_(data, from, to, now);
  const f = function (d) { return Utilities.formatDate(d, TZ, 'dd/MM/yyyy'); };
  const kpi = function (k) {
    return { rev: k.rev, orders: k.orders, aov: k.aov, customers: k.customers, newCus: k.newCus, returnRate: k.returnRate,
             cancel: k.cancel, cancelRate: k.cancelRate, discount: k.discount, ship: k.ship,
             receivable: k.receivable || 0, receivableCount: k.receivableCount || 0 };
  };

  // Nhiệt độ: thứ x khung giờ (trong kỳ)
  const SL = [[0, 9], [9, 12], [12, 14], [14, 18], [18, 21], [21, 24]];
  const heat = [1, 2, 3, 4, 5, 6, 0].map(function (wd) {
    return SL.map(function (s) {
      return R.cur.list.filter(function (o) { return o.dp.wd === wd && o.dp.h >= s[0] && o.dp.h < s[1]; }).length;
    });
  });

  // Danh mục: thêm số đơn có yêu cầu riêng
  const inP = {}; R.cur.list.forEach(function (o) { inP[o.id] = 1; });
  const catBySku = {}; data.products.forEach(function (p) { catBySku[String(p['SKU']).trim()] = String(p['Danh mục'] || 'Khác') || 'Khác'; });
  const catCustom = {};
  data.lines.forEach(function (l) {
    if (!inP[String(l['Mã đơn']).trim()]) return;
    const c = catBySku[String(l['SKU']).trim()] || 'Khác';
    const x = catCustom[c] = catCustom[c] || [0, 0];
    x[0]++; if (String(l['Ghi chú dòng'] || '').trim()) x[1]++;
  });

  // Sắp hết hàng
  const sp = table_(ss, 'SP'), c = sp.col;
  const low = [];
  sp.rows.forEach(function (r) {
    const st = r[c['Tồn kho']];
    if (!String(r[c['SKU']]).trim() || isTrue_(r[c['Ngừng bán']]) || comboNeed_(sp, r).length || st === '' || st == null || !isFinite(Number(st))) return;
    if (Number(st) <= LOW_STOCK) low.push({ name: spName_(sp, r), stock: Number(st) });
  });
  low.sort(function (a, b) { return a.stock - b.stock; });

  const segs = R.segments.map(function (s) {
    return { name: s[0], count: s[1], share: s[2], spend: s[3], spendShare: s[4], avg: s[5], avgOrders: s[6],
             kenh: s[7], cat: s[8], act: s[9], rule: SEG_RULE[s[0]] || '' };
  });

  // Khách theo hạng thành viên (theo chi tiêu 12 tháng)
  const tiers = tiers_(ss), lmap = loyaltyMap_(table_(ss, 'DH'), now);
  const tierCount = tiers.map(function (t) { return { name: t.name, pct: t.pct, count: 0, points: 0 }; });
  Object.keys(lmap).forEach(function (ph) {
    const t = tierOf_(tiers, lmap[ph].s), x = tierCount.find(function (y) { return y.name === t.name; });
    if (x) { x.count++; x.points += lmap[ph].p; }
  });
  const ptsOut = Object.keys(lmap).reduce(function (s0, k) { return s0 + Math.max(0, lmap[k].p); }, 0);

  return {
    tiers: tierCount, pointsOutstanding: ptsOut, pointValue: loyCfg_(config_(ss)).val,
    shop: String(config_(ss).ten_shop || ''),
    range: { from: f(from), to: f(to), fromIso: Utilities.formatDate(from, TZ, 'yyyy-MM-dd'), toIso: Utilities.formatDate(to, TZ, 'yyyy-MM-dd') },
    updated: Utilities.formatDate(now, TZ, 'HH:mm, dd/MM'),
    cur: kpi(R.cur), prev: kpi(R.prev),
    months: R.months.map(function (m) { return { label: m.label, rev: m.rev, orders: m.orders, cust: m.cust, newCus: m.newCus, ret: m.ret }; }),
    channels: R.channels.map(function (x) { return { name: x[0], orders: x[1], rev: x[2], share: x[3], cust: x[5] }; }),
    categories: R.categories.map(function (x) {
      const cc = catCustom[x[0]] || [0, 0];
      return { name: x[0], qty: x[1], rev: x[2], share: x[3], orders: x[4], custom: cc[0] ? cc[1] / cc[0] : 0 };
    }),
    products: R.products.map(function (x) { return { sku: x[0], name: x[1], cat: x[2], qty: x[3], rev: x[4], share: x[5], custom: x[6] }; }),
    regions: R.regions.map(function (x) { return { name: x[0], orders: x[1], rev: x[2], share: x[3] }; }),
    heat: heat,
    segments: segs,
    totalCustomers: R.totalCustomers,
    top: R.topCustomers.map(function (x) { return { name: x[0], phone: x[1], kenh: x[2], orders: x[3], spend: x[4], last: Utilities.formatDate(x[5], TZ, 'dd/MM/yyyy'), seg: x[6] }; }),
    lowStock: low.slice(0, 20)
  };
}
