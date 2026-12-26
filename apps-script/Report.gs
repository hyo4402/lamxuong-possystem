/**
 * BÁO CÁO KINH DOANH & CHÂN DUNG KHÁCH HÀNG
 * Tạo / làm mới tab "BaoCao" từ các tab DonHang, ChiTietDon, KhachHang, SanPham.
 * Chạy: menu 🧾 Đơn hàng > 📊 Cập nhật báo cáo  (hoặc bật tự cập nhật mỗi sáng).
 *
 * Quy ước số liệu:
 *  - Doanh thu = cột "Tổng" của đơn (đã trừ giảm giá, gồm phí ship). Đơn "Đã hủy" không tính.
 *  - Khách được nhận diện theo SĐT (đơn không có SĐT = khách lẻ, không tính vào chỉ số khách).
 */

const RP_TAB = 'BaoCao';
const RP_HUY = 'Đã hủy';

// Ngưỡng phân khúc khách (chỉnh tại đây nếu cần)
const SEG = {
  VIP_ORDERS: 3,          // từ 3 đơn trở lên => VIP
  VIP_TOP_SPEND: 0.2,     // hoặc nằm trong top 20% chi tiêu
  NEW_DAYS: 60,           // 1 đơn, mua trong 60 ngày gần đây => khách mới
  ACTIVE_DAYS: 90         // có đơn trong 90 ngày gần đây => còn hoạt động
};

const SEG_INFO = {
  'VIP':                 { order: 1, act: 'Chăm sóc riêng: ưu đãi sinh nhật, mời xem mẫu mới trước, xin đánh giá/feedback.' },
  'Trung thành':         { order: 2, act: 'Đẩy lên VIP: gợi ý combo/quà tặng kèm, tích điểm, giới thiệu bạn bè.' },
  'Khách mới':           { order: 3, act: 'Tin nhắn cảm ơn + hướng dẫn bảo quản, ưu đãi đơn thứ 2 trong 30 ngày.' },
  'Có nguy cơ rời bỏ':   { order: 4, act: 'Nhắn lại ngay: mẫu mới theo sở thích cũ, mã giảm giá có hạn.' },
  'Mua 1 lần, đã lâu':   { order: 5, act: 'Tái kích hoạt theo dịp (lễ, Tết), không spam; chấp nhận mất một phần.' }
};

/* ======================= ĐIỂM VÀO ======================= */
function buildReport() {
  const ss = ss_();
  let sh = ss.getSheetByName(RP_TAB);
  if (!sh) sh = ss.insertSheet(RP_TAB, 0);

  // giữ lại khoảng ngày người dùng đã chọn
  const tz = TZ;
  const now = new Date();
  let from = rpDate_(sh.getRange('C3').getValue());
  let to = rpDate_(sh.getRange('F3').getValue());
  if (!from || !to) {
    to = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    from = new Date(now.getFullYear(), now.getMonth(), 1);
  }
  if (from > to) { const t = from; from = to; to = t; }

  const data = rpLoad_(ss);
  const R = computeReport_(data, from, to, now);
  renderReport_(sh, R, from, to, now, tz);
  SpreadsheetApp.flush();
  try { ss.toast('Báo cáo đã cập nhật', 'BaoCao', 3); } catch (e) {}
}

function installReportTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'buildReport') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('buildReport').timeBased().atHour(6).everyDays(1).inTimezone(TZ).create();
  try { SpreadsheetApp.getUi().alert('Đã bật: báo cáo tự cập nhật khoảng 6-7 giờ sáng mỗi ngày.'); } catch (e) {}
}

/* ======================= ĐỌC DỮ LIỆU ======================= */
function rpLoad_(ss) {
  const pick = function (key, fields) {
    const t = table_(ss, key);
    return t.rows.map(function (r) {
      const o = {};
      fields.forEach(function (f) { o[f] = r[t.col[f]]; });
      return o;
    });
  };
  return {
    orders: pick('DH', ['Mã đơn', 'Ngày tạo', 'Mã KH', 'Tên KH', 'SĐT', 'Địa chỉ giao', 'Tạm tính', 'Giảm giá', 'Phí ship', 'Tổng', 'Đã cọc', 'Còn lại', 'Thanh toán', 'Trạng thái', 'Kênh']),
    lines: pick('CT', ['Mã đơn', 'Ngày', 'SKU', 'Tên SP', 'SL', 'Đơn giá', 'Thành tiền', 'Ghi chú dòng']).map(rpCombo_),
    customers: pick('KH', ['Mã KH', 'Tên KH', 'SĐT', 'Địa chỉ', 'Kênh']),
    products: pick('SP', ['SKU', 'Tên SP', 'Danh mục'])
  };
}

function rpDate_(v) {
  if (v instanceof Date && !isNaN(v.getTime())) return v;
  const s = String(v || '').trim();
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0));
  return null;
}
function rpPhone_(v) {
  let s = String(v == null ? '' : v).replace(/\D/g, '');
  if (!s) return '';
  if (s.indexOf('84') === 0 && s.length === 11) s = '0' + s.slice(2);
  else if (s.length === 9) s = '0' + s;
  return s;
}
function rpNum_(v) { const n = Number(v); return isNaN(n) ? 0 : n; }
/* Ngày/giờ theo múi giờ VN (không phụ thuộc múi giờ cài trong project) */
function rpParts_(d) {
  if (typeof Utilities !== 'undefined') {
    const s = Utilities.formatDate(d, TZ, 'yyyy|MM|dd|H|u').split('|');
    return { y: +s[0], m: +s[1] - 1, day: +s[2], h: +s[3], wd: (+s[4]) % 7, key: s[0] + s[1] + s[2] };
  }
  const pad = function (n) { return (n < 10 ? '0' : '') + n; };
  return { y: d.getFullYear(), m: d.getMonth(), day: d.getDate(), h: d.getHours(), wd: d.getDay(), key: d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) };
}
function rpMoney_(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ'; }

/* Tỉnh/thành: lấy phần cuối địa chỉ sau dấu phẩy, chuẩn hoá vài cách viết phổ biến */
function rpRegion_(addr) {
  const parts = String(addr || '').split(/[,\-]/).map(function (x) { return x.trim(); }).filter(String);
  if (!parts.length) return 'Chưa rõ';
  const raw = parts[parts.length - 1];
  const k = raw.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (/(^| )(hcm|tphcm|ho chi minh|sai gon|sg)( |$)/.test(k) || k === 'tp hcm') return 'TP.HCM';
  if (/(^| )(ha noi|hn|hanoi)( |$)/.test(k)) return 'Hà Nội';
  if (/da nang/.test(k)) return 'Đà Nẵng';
  if (/can tho/.test(k)) return 'Cần Thơ';
  if (/hai phong/.test(k)) return 'Hải Phòng';
  return raw.replace(/^(tp\.?|thành phố|tỉnh)\s*/i, '').trim() || 'Chưa rõ';
}

/* ======================= TÍNH TOÁN (thuần, không đụng Sheet) ======================= */
function computeReport_(data, from, to, now) {
  const DAY = 86400000;
  // so sánh theo "khóa ngày" yyyyMMdd theo giờ VN
  const fromK = rpParts_(from).key, toK = rpParts_(to).key;
  const nDays = Math.round((Date.UTC(+toK.slice(0, 4), +toK.slice(4, 6) - 1, +toK.slice(6)) - Date.UTC(+fromK.slice(0, 4), +fromK.slice(4, 6) - 1, +fromK.slice(6))) / DAY) + 1;
  const shiftK = function (k, days) {
    const t = new Date(Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6)) + days * DAY);
    const pad = function (n) { return (n < 10 ? '0' : '') + n; };
    return t.getUTCFullYear() + pad(t.getUTCMonth() + 1) + pad(t.getUTCDate());
  };
  const pFromK = shiftK(fromK, -nDays), pToK = shiftK(fromK, -1);
  const toP = rpParts_(to);

  // tra cứu
  const cusByPhone = {}, cusById = {};
  data.customers.forEach(function (c) {
    const p = rpPhone_(c['SĐT']);
    if (p) cusByPhone[p] = c;
    if (c['Mã KH']) cusById[String(c['Mã KH'])] = c;
  });
  const catBySku = {};
  data.products.forEach(function (p) { catBySku[String(p['SKU']).trim()] = String(p['Danh mục'] || 'Khác') || 'Khác'; });

  // đơn hợp lệ
  const orders = [];
  data.orders.forEach(function (o) {
    const d = rpDate_(o['Ngày tạo']);
    if (!d || !String(o['Mã đơn']).trim()) return;
    const phone = rpPhone_(o['SĐT']);
    const cus = (phone && cusByPhone[phone]) || cusById[String(o['Mã KH'])] || null;
    const dp = rpParts_(d);
    orders.push({
      id: String(o['Mã đơn']).trim(), t: d.getTime(), d: d, dp: dp, k: dp.key,
      key: phone || rpPhone_(cus && cus['SĐT']) || (o['Mã KH'] ? 'ID:' + o['Mã KH'] : ''),
      name: String(o['Tên KH'] || (cus && cus['Tên KH']) || ''), phone: phone,
      // kênh của ĐƠN (đơn cũ chưa có thì lấy kênh đầu tiên của khách); kênh của KHÁCH = first channel
      kenh: String(o['Kênh'] || (cus && cus['Kênh']) || '').trim() || 'Chưa rõ',
      cusKenh: String((cus && cus['Kênh']) || o['Kênh'] || '').trim() || 'Chưa rõ',
      region: rpRegion_(o['Địa chỉ giao'] || (cus && cus['Địa chỉ'])),
      tong: rpNum_(o['Tổng']), giam: rpNum_(o['Giảm giá']), ship: rpNum_(o['Phí ship']),
      coc: rpNum_(o['Đã cọc']), conlai: rpNum_(o['Còn lại']),
      tt: String(o['Thanh toán'] || 'Khác') || 'Khác',
      huy: String(o['Trạng thái']).trim() === RP_HUY,
      status: String(o['Trạng thái'] || '')
    });
  });
  const valid = orders.filter(function (o) { return !o.huy; });
  const byId = {}; orders.forEach(function (o) { byId[o.id] = o; });

  // đơn đầu tiên của mỗi khách (toàn thời gian, không tính đơn hủy)
  const firstT = {};
  valid.forEach(function (o) { if (o.key && (!(o.key in firstT) || o.t < firstT[o.key])) firstT[o.key] = o.t; });

  const firstK = {};
  Object.keys(firstT).forEach(function (k) { firstK[k] = rpParts_(new Date(firstT[k])).key; });
  function periodKpi(a, b) {
    const inP = valid.filter(function (o) { return o.k >= a && o.k <= b; });
    const all = orders.filter(function (o) { return o.k >= a && o.k <= b; });
    const rev = sum(inP, 'tong');
    const keys = uniq(inP.map(function (o) { return o.key; }).filter(String));
    const news = keys.filter(function (k) { return firstK[k] >= a && firstK[k] <= b; }).length;
    return {
      rev: rev, orders: inP.length, aov: inP.length ? rev / inP.length : 0,
      customers: keys.length, newCus: news, returnRate: keys.length ? (keys.length - news) / keys.length : 0,
      cancel: all.length - inP.length, cancelRate: all.length ? (all.length - inP.length) / all.length : 0,
      discount: sum(inP, 'giam'), ship: sum(inP, 'ship'),
      depositRate: inP.length ? inP.filter(function (o) { return o.coc > 0; }).length / inP.length : 0,
      list: inP
    };
  }
  const cur = periodKpi(fromK, toK), prev = periodKpi(pFromK, pToK);
  const receivable = valid.filter(function (o) { return o.conlai > 0 && o.status !== 'Đã giao'; });
  cur.receivable = sum(receivable, 'conlai'); cur.receivableCount = receivable.length;

  // xu hướng 12 tháng, kết thúc ở tháng của "Đến ngày"
  const months = [];
  for (let i = 11; i >= 0; i--) {
    const m = new Date(Date.UTC(toP.y, toP.m - i, 1));
    months.push({ y: m.getUTCFullYear(), m: m.getUTCMonth(), label: pad2(m.getUTCMonth() + 1) + '/' + m.getUTCFullYear(), rev: 0, orders: 0, newCus: 0, keys: {} });
  }
  const mIdx = {}; months.forEach(function (m, i) { mIdx[m.y + '-' + m.m] = i; });
  valid.forEach(function (o) {
    const i = mIdx[o.dp.y + '-' + o.dp.m];
    if (i === undefined) return;
    months[i].rev += o.tong; months[i].orders++;
    if (o.key) months[i].keys[o.key] = 1;
    if (o.key && firstT[o.key] === o.t) months[i].newCus++;
  });

  months.forEach(function (m) {
    m.cust = Object.keys(m.keys).length;
    m.ret = m.cust ? (m.cust - m.newCus) / m.cust : 0;
    m.aov = m.orders ? m.rev / m.orders : 0;
    delete m.keys;
  });

  // theo kênh (trong kỳ)
  const channels = groupBy(cur.list, function (o) { return o.kenh; }, function (g, k) {
    const rev = sum(g, 'tong');
    return [k, g.length, rev, cur.rev ? rev / cur.rev : 0, rev / g.length, uniq(g.map(function (o) { return o.key; }).filter(String)).length];
  }).sort(function (a, b) { return b[2] - a[2]; });

  // dòng sản phẩm trong kỳ (bỏ đơn hủy)
  const linesP = data.lines.filter(function (l) {
    const o = byId[String(l['Mã đơn']).trim()];
    return o && !o.huy && o.k >= fromK && o.k <= toK;
  }).map(function (l) {
    const sku = String(l['SKU']).trim();
    return { sku: sku, name: String(l['Tên SP']), cat: catBySku[sku] || 'Khác', sl: rpNum_(l['SL']),
             amt: rpNum_(l['Thành tiền']), custom: String(l['Ghi chú dòng'] || '').trim() !== '', order: String(l['Mã đơn']).trim() };
  });
  const lineRev = sum(linesP, 'amt');
  const products = groupBy(linesP, function (l) { return l.sku; }, function (g, k) {
    const rev = sum(g, 'amt');
    return [k, g[0].name, g[0].cat, sum(g, 'sl'), rev, lineRev ? rev / lineRev : 0, g.filter(function (l) { return l.custom; }).length / g.length];
  }).sort(function (a, b) { return b[4] - a[4]; }).slice(0, 10);
  const categories = groupBy(linesP, function (l) { return l.cat; }, function (g, k) {
    const rev = sum(g, 'amt');
    return [k, sum(g, 'sl'), rev, lineRev ? rev / lineRev : 0, uniq(g.map(function (l) { return l.order; })).length];
  }).sort(function (a, b) { return b[2] - a[2]; });
  const customRate = linesP.length ? linesP.filter(function (l) { return l.custom; }).length / linesP.length : 0;

  // khu vực (trong kỳ)
  const regions = groupBy(cur.list, function (o) { return o.region; }, function (g, k) {
    const rev = sum(g, 'tong');
    return [k, g.length, rev, cur.rev ? rev / cur.rev : 0, uniq(g.map(function (o) { return o.key; }).filter(String)).length];
  }).sort(function (a, b) { return b[2] - a[2]; }).slice(0, 10);

  // hành vi (trong kỳ)
  const pay = groupBy(cur.list, function (o) { return o.tt; }, function (g, k) {
    return [k, g.length, cur.orders ? g.length / cur.orders : 0, sum(g, 'tong')];
  }).sort(function (a, b) { return b[1] - a[1]; });
  const WD = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const weekday = [1, 2, 3, 4, 5, 6, 0].map(function (w) {
    const g = cur.list.filter(function (o) { return o.dp.wd === w; });
    return [WD[w], g.length, sum(g, 'tong')];
  });
  const SLOTS = [['0h-9h', 0, 9], ['9h-12h', 9, 12], ['12h-14h', 12, 14], ['14h-18h', 14, 18], ['18h-21h', 18, 21], ['21h-24h', 21, 24]];
  const hours = SLOTS.map(function (s) {
    const g = cur.list.filter(function (o) { const h = o.dp.h; return h >= s[1] && h < s[2]; });
    return [s[0], g.length, cur.orders ? g.length / cur.orders : 0];
  });

  // phân khúc khách (toàn thời gian, tính đến hôm nay)
  const nowT = now.getTime();
  const catByOrder = {};
  data.lines.forEach(function (l) {
    const id = String(l['Mã đơn']).trim(), cat = catBySku[String(l['SKU']).trim()] || 'Khác';
    const m = catByOrder[id] = catByOrder[id] || {};
    m[cat] = (m[cat] || 0) + rpNum_(l['Thành tiền']);
  });
  const cusAgg = {};
  valid.forEach(function (o) {
    if (!o.key) return;
    const c = cusAgg[o.key] = cusAgg[o.key] || { key: o.key, name: o.name, phone: o.phone, kenh: o.cusKenh, orders: 0, spend: 0, last: 0, cats: {} };
    c.orders++; c.spend += o.tong - o.ship;   // chi tiêu khách = tiền hàng, không gồm ship
    if (o.t > c.last) { c.last = o.t; if (o.name) c.name = o.name; }
    const cats = catByOrder[o.id] || {};
    Object.keys(cats).forEach(function (k) { c.cats[k] = (c.cats[k] || 0) + cats[k]; });
  });
  const custs = Object.keys(cusAgg).map(function (k) { return cusAgg[k]; });
  const spends = custs.map(function (c) { return c.spend; }).sort(function (a, b) { return b - a; });
  const vipCut = spends.length ? spends[Math.max(0, Math.ceil(spends.length * SEG.VIP_TOP_SPEND) - 1)] : Infinity;
  custs.forEach(function (c) {
    const days = (nowT - c.last) / DAY;
    if (c.orders >= SEG.VIP_ORDERS || (spends.length >= 5 && c.spend >= vipCut && c.orders >= 2)) c.seg = 'VIP';
    else if (c.orders >= 2) c.seg = days <= SEG.ACTIVE_DAYS ? 'Trung thành' : 'Có nguy cơ rời bỏ';
    else c.seg = days <= SEG.NEW_DAYS ? 'Khách mới' : 'Mua 1 lần, đã lâu';
  });
  const totalSpend = sum(custs, 'spend');
  const segments = Object.keys(SEG_INFO).map(function (s) {
    const g = custs.filter(function (c) { return c.seg === s; });
    const sp = sum(g, 'spend');
    const kenh = topKey(g.reduce(function (m, c) { m[c.kenh] = (m[c.kenh] || 0) + 1; return m; }, {}));
    const cat = topKey(g.reduce(function (m, c) { Object.keys(c.cats).forEach(function (k) { m[k] = (m[k] || 0) + c.cats[k]; }); return m; }, {}));
    return [s, g.length, custs.length ? g.length / custs.length : 0, sp, totalSpend ? sp / totalSpend : 0, g.length ? sp / g.length : 0,
            g.length ? sum(g, 'orders') / g.length : 0, kenh || '-', cat || '-', SEG_INFO[s].act];
  });
  const topCustomers = custs.slice().sort(function (a, b) { return b.spend - a.spend; }).slice(0, 10).map(function (c) {
    return [c.name || '(không tên)', c.phone || '', c.kenh, c.orders, c.spend, new Date(c.last), c.seg];
  });

  return { cur: cur, prev: prev, months: months, channels: channels, products: products, categories: categories,
           customRate: customRate, regions: regions, pay: pay, weekday: weekday, hours: hours,
           segments: segments, topCustomers: topCustomers, totalCustomers: custs.length };

  // helpers
  function sum(a, f) { return a.reduce(function (s, x) { return s + (Number(x[f]) || 0); }, 0); }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function groupBy(a, kf, rf) {
    const m = {}; a.forEach(function (x) { const k = kf(x); (m[k] = m[k] || []).push(x); });
    return Object.keys(m).map(function (k) { return rf(m[k], k); });
  }
  function topKey(m) { let best = '', v = -1; Object.keys(m).forEach(function (k) { if (m[k] > v) { v = m[k]; best = k; } }); return best; }
}


/* ======================= VẼ DASHBOARD ======================= */
const RP_DATA = '_bc_data';
const RP_C = {
  bg: '#f2f4f2', card: '#ffffff', band: '#23473b', band2: '#2f5d4e', soft: '#e4ede9', line: '#e1e5e1',
  text: '#1b1f1c', muted: '#5d655f', accent: '#2f5d4e', amber: '#c08a2b', up: '#1a7f4b', down: '#b42318', input: '#fffbea',
  palette: ['#2f5d4e', '#c08a2b', '#5b7083', '#8a9a5b', '#a8c3b7', '#d9b77a', '#9aa7b3']
};
const RP_W = 88;          // độ rộng 1 cột lưới (px)
const RP_HALF = 6 * RP_W; // nửa dashboard

function renderReport_(sh, R, from, to, now, tz) {
  const C = RP_C, MONEY = '#,##0', PCT = '0.0%', INT = '#,##0', DATE = 'dd/mm/yyyy';
  const ss = sh.getParent();

  /* ---- 1. Ghi số liệu nguồn cho biểu đồ vào tab ẩn ---- */
  let dt = ss.getSheetByName(RP_DATA);
  if (!dt) dt = ss.insertSheet(RP_DATA);
  dt.clear();
  const blocks = {};
  function block(name, row, headers, rows) {
    dt.getRange(row, 1, 1, headers.length).setValues([headers]);
    if (rows.length) dt.getRange(row + 1, 1, rows.length, headers.length).setValues(rows);
    blocks[name] = { row: row, n: rows.length, cols: headers.length };
  }
  block('months', 1, ['Tháng', 'Doanh thu', 'Số đơn', 'TB / đơn', 'Khách mua', 'Khách mới', 'Tỉ lệ quay lại'],
    R.months.map(function (m) { return [m.label, m.rev, m.orders, m.aov, m.cust, m.newCus, m.ret]; }));
  block('channel', 16, ['Kênh', 'Doanh thu'], R.channels.map(function (c) { return [c[0], c[2]]; }).slice(0, 12));
  block('cat', 30, ['Danh mục', 'Doanh thu'], R.categories.map(function (c) { return [c[0], c[2]]; }).slice(0, 12));
  block('weekday', 44, ['Ngày', 'Số đơn'], R.weekday.map(function (w) { return [w[0], w[1]]; }));
  block('hours', 54, ['Khung giờ', 'Số đơn'], R.hours.map(function (h) { return [h[0], h[1]]; }));
  block('seg', 64, ['Phân khúc', 'Số khách'], R.segments.map(function (s) { return [s[0], s[1]]; }));
  block('region', 72, ['Tỉnh / thành', 'Doanh thu'], R.regions.map(function (r) { return [r[0], r[2]]; }));
  dt.hideSheet();

  /* ---- 2. Dọn tab dashboard ---- */
  sh.getCharts().forEach(function (ch) { sh.removeChart(ch); });
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).breakApart();
  sh.clear(); sh.clearConditionalFormatRules();
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).clearDataValidations();
  sh.setHiddenGridlines(true);
  if (sh.getMaxColumns() < 14) sh.insertColumnsAfter(sh.getMaxColumns(), 14 - sh.getMaxColumns());
  if (sh.getMaxRows() < 140) sh.insertRowsAfter(sh.getMaxRows(), 140 - sh.getMaxRows());
  sh.setColumnWidth(1, 18);
  for (let c = 2; c <= 13; c++) sh.setColumnWidth(c, RP_W);
  sh.setColumnWidth(14, 18);
  const all = sh.getRange(1, 1, 140, 14);
  all.setBackground(C.bg).setFontFamily('Arial').setFontSize(10).setFontColor(C.text).setVerticalAlignment('middle');
  sh.setRowHeights(1, 140, 21);
  try { sh.setTabColor(C.accent); } catch (e) {}

  /* ---- 3. Thanh tiêu đề + bộ lọc ngày ---- */
  sh.setRowHeight(1, 12); sh.setRowHeight(2, 46); sh.setRowHeight(3, 34); sh.setRowHeight(4, 14);
  const shop = String(config_(ss).ten_shop || '').trim();
  sh.getRange('B2:M2').merge().setValue((shop ? shop + '  |  ' : '') + 'Dashboard bán hàng')
    .setBackground(C.band).setFontColor('#ffffff').setFontSize(18).setFontWeight('bold');
  sh.getRange('B3:M3').setBackground(C.band2).setFontColor('#dfe9e4').setFontSize(10);
  sh.getRange('B3').setValue('Từ ngày').setHorizontalAlignment('right');
  sh.getRange('C3:D3').merge().setValue(from);
  sh.getRange('E3').setValue('Đến ngày').setHorizontalAlignment('right');
  sh.getRange('F3:G3').merge().setValue(to);
  [sh.getRange('C3:D3'), sh.getRange('F3:G3')].forEach(function (r) {
    r.setNumberFormat(DATE).setBackground(C.input).setFontColor(C.text).setFontWeight('bold').setHorizontalAlignment('center')
      .setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build());
  });
  sh.getRange('H3:M3').merge().setValue('Đổi ngày rồi bấm 🧾 Đơn hàng > 📊 Cập nhật báo cáo      Cập nhật: ' + Utilities.formatDate(now, tz, 'dd/MM/yyyy HH:mm'))
    .setHorizontalAlignment('right').setFontSize(9);

  /* ---- 4. Thẻ KPI (6 thẻ x 2 cột) ---- */
  const k = R.cur, p = R.prev, mrow = blocks.months.row + 1, mN = blocks.months.n;
  const spark = function (col, type, color) {
    const ref = "'" + RP_DATA + "'!" + col + mrow + ':' + col + (mrow + mN - 1);
    return type === 'line'
      ? '=SPARKLINE(' + ref + ',{"charttype","line";"color","' + color + '";"linewidth",2;"ymin",0;"ymax",1})'
      : '=SPARKLINE(' + ref + ',{"charttype","column";"color","' + color + '";"empty","zero"})';
  };
  const cards = [
    ['Doanh thu', k.rev, MONEY, p.rev, spark('B', 'column', C.accent)],
    ['Số đơn', k.orders, INT, p.orders, spark('C', 'column', C.accent)],
    ['Giá trị TB / đơn', k.aov, MONEY, p.aov, spark('D', 'column', C.accent)],
    ['Khách mua', k.customers, INT, p.customers, spark('E', 'column', C.accent)],
    ['Khách mới', k.newCus, INT, p.newCus, spark('F', 'column', C.amber)],
    ['Tỉ lệ khách quay lại', k.returnRate, PCT, p.returnRate, spark('G', 'line', C.accent)]
  ];
  sh.setRowHeight(5, 26); sh.setRowHeight(6, 40); sh.setRowHeight(7, 22); sh.setRowHeight(8, 34); sh.setRowHeight(9, 14);
  cards.forEach(function (cd, i) {
    const col = 2 + i * 2;
    const box = sh.getRange(5, col, 4, 2).setBackground(C.card);
    box.setBorder(true, true, true, true, null, null, C.line, SpreadsheetApp.BorderStyle.SOLID);
    sh.getRange(5, col, 1, 2).merge().setValue(cd[0]).setFontColor(C.muted).setFontSize(9).setHorizontalAlignment('left');
    sh.getRange(6, col, 1, 2).merge().setValue(cd[1]).setNumberFormat(cd[2]).setFontSize(19).setFontWeight('bold').setHorizontalAlignment('left');
    let txt = '', color = C.muted;
    if (cd[3]) {
      const d = (cd[1] - cd[3]) / Math.abs(cd[3]);
      txt = (d >= 0 ? '▲ ' : '▼ ') + Math.abs(d * 100).toFixed(1) + '% so với kỳ trước';
      color = d >= 0 ? C.up : C.down;
    } else if (cd[1]) txt = 'kỳ trước chưa có số liệu';
    sh.getRange(7, col, 1, 2).merge().setValue(txt).setFontSize(9).setFontColor(color).setHorizontalAlignment('left');
    sh.getRange(8, col, 1, 2).merge().setFormula(cd[4]);
  });

  /* ---- 5. Dải chỉ số phụ ---- */
  sh.setRowHeight(10, 20); sh.setRowHeight(11, 26); sh.setRowHeight(12, 16);
  const minis = [
    ['Đơn hủy', (k.cancelRate * 100).toFixed(1) + '%  (' + k.cancel + ' đơn)'],
    ['Còn phải thu (đơn chưa giao)', rpMoney_(k.receivable) + '  (' + k.receivableCount + ' đơn)'],
    ['Giảm giá / phí ship trong kỳ', rpMoney_(k.discount) + '  /  ' + rpMoney_(k.ship)],
    ['Đơn có cọc / dòng SP đặt riêng', (k.depositRate * 100).toFixed(0) + '%  /  ' + (R.customRate * 100).toFixed(0) + '%']
  ];
  minis.forEach(function (m, i) {
    const col = 2 + i * 3;
    sh.getRange(10, col, 2, 3).setBackground(C.card).setBorder(true, true, true, true, null, null, C.line, SpreadsheetApp.BorderStyle.SOLID);
    sh.getRange(10, col, 1, 3).merge().setValue(m[0]).setFontSize(9).setFontColor(C.muted);
    sh.getRange(11, col, 1, 3).merge().setValue(m[1]).setFontWeight('bold').setFontSize(11);
  });

  /* ---- 6. Lưới biểu đồ ---- */
  const charts = [];
  function heading(row, col, text, span) {
    sh.getRange(row, col, 1, span || 6).merge().setValue(text).setFontWeight('bold').setFontSize(12).setFontColor(C.accent);
    sh.setRowHeight(row, 30);
  }
  function base(type, name, labelCol, valueCols, width, height, row, col) {
    const b = blocks[name];
    let cb = sh.newChart().setChartType(type)
      .setHiddenDimensionStrategy(Charts.ChartHiddenDimensionStrategy.SHOW_BOTH)
      .addRange(dt.getRange(b.row, labelCol, Math.max(b.n, 1) + 1, 1));
    valueCols.forEach(function (vc) { cb = cb.addRange(dt.getRange(b.row, vc, Math.max(b.n, 1) + 1, 1)); });
    return cb.setOption('headerRowCount', 1).setOption('width', width).setOption('height', height)
      .setOption('backgroundColor', C.card).setOption('fontName', 'Arial')
      .setOption('legend', { position: 'none' }).setOption('chartArea', { left: 70, top: 18, width: '78%', height: '72%' })
      .setPosition(row, col, 0, 0);
  }

  heading(13, 2, 'Doanh thu và số đơn 12 tháng', 12);
  charts.push(base(Charts.ChartType.COMBO, 'months', 1, [2, 3], 12 * RP_W, 300, 14, 2)
    .setOption('series', { 0: { type: 'bars', targetAxisIndex: 0, color: C.accent }, 1: { type: 'line', targetAxisIndex: 1, color: C.amber, lineWidth: 3, pointSize: 6 } })
    .setOption('vAxes', { 0: { format: 'short', gridlines: { color: C.line } }, 1: { format: '0', gridlines: { count: 0 } } })
    .setOption('legend', { position: 'top', alignment: 'end' })
    .setOption('chartArea', { left: 70, top: 30, width: '86%', height: '72%' }).build());

  heading(30, 2, 'Doanh thu theo kênh'); heading(30, 8, 'Doanh thu theo danh mục');
  charts.push(base(Charts.ChartType.PIE, 'channel', 1, [2], RP_HALF - 8, 260, 31, 2)
    .setOption('pieHole', 0.55).setOption('colors', C.palette).setOption('pieSliceText', 'percentage')
    .setOption('legend', { position: 'right' }).setOption('chartArea', { left: 16, top: 16, width: '90%', height: '86%' }).build());
  charts.push(base(Charts.ChartType.BAR, 'cat', 1, [2], RP_HALF - 8, 260, 31, 8)
    .setOption('colors', [C.accent]).setOption('hAxis', { format: 'short', gridlines: { color: C.line } })
    .setOption('chartArea', { left: 110, top: 16, width: '68%', height: '80%' }).build());

  heading(45, 2, 'Số đơn theo ngày trong tuần'); heading(45, 8, 'Số đơn theo khung giờ tạo đơn');
  charts.push(base(Charts.ChartType.COLUMN, 'weekday', 1, [2], RP_HALF - 8, 250, 46, 2)
    .setOption('colors', [C.accent]).setOption('vAxis', { format: '0', gridlines: { color: C.line } }).build());
  charts.push(base(Charts.ChartType.COLUMN, 'hours', 1, [2], RP_HALF - 8, 250, 46, 8)
    .setOption('colors', [C.amber]).setOption('vAxis', { format: '0', gridlines: { color: C.line } }).build());

  heading(59, 2, 'Cơ cấu khách hàng theo phân khúc'); heading(59, 8, 'Top tỉnh / thành theo doanh thu');
  charts.push(base(Charts.ChartType.PIE, 'seg', 1, [2], RP_HALF - 8, 260, 60, 2)
    .setOption('pieHole', 0.55).setOption('colors', C.palette).setOption('pieSliceText', 'value')
    .setOption('legend', { position: 'right' }).setOption('chartArea', { left: 16, top: 16, width: '90%', height: '86%' }).build());
  charts.push(base(Charts.ChartType.BAR, 'region', 1, [2], RP_HALF - 8, 260, 60, 8)
    .setOption('colors', [C.accent]).setOption('hAxis', { format: 'short', gridlines: { color: C.line } })
    .setOption('chartArea', { left: 100, top: 16, width: '70%', height: '80%' }).build());

  /* ---- 7. Bảng có thanh % ---- */
  const bar = function (x) { const n = Math.round(Math.max(0, Math.min(1, x)) * 14); return n ? '█'.repeat(n) : '▏'; };
  function table(row, title, spans, headers, rows, fmts, opts) {
    opts = opts || {};
    heading(row, 2, title, 12);
    let r = row + 1;
    const put = function (vals, isHead) {
      let col = 2;
      spans.forEach(function (s, i) {
        const rg = sh.getRange(r, col, 1, s);
        if (s > 1) rg.merge();
        rg.setValue(vals[i]).setBackground(isHead ? C.soft : C.card);
        if (isHead) rg.setFontWeight('bold').setFontSize(9).setFontColor(C.muted);
        else {
          if (fmts[i]) rg.setNumberFormat(fmts[i]);
          if (opts.barCol === i) rg.setFontColor(C.accent).setFontSize(8);
          if (opts.wrapCol === i) rg.setWrap(true).setFontSize(9);
        }
        if (typeof vals[i] === 'number' || (fmts[i] && fmts[i] !== '@')) rg.setHorizontalAlignment('right');
        col += s;
      });
      sh.getRange(r, 2, 1, 12).setBorder(null, null, true, null, null, null, C.line, SpreadsheetApp.BorderStyle.SOLID);
      if (!isHead && opts.rowHeight) sh.setRowHeight(r, opts.rowHeight);
      r++;
    };
    put(headers, true);
    if (!rows.length) { sh.getRange(r, 2, 1, 12).merge().setValue('Chưa có dữ liệu').setFontColor(C.muted).setBackground(C.card); r++; }
    rows.forEach(function (v) { put(v, false); });
    return r + 1;
  }

  let row = 74;
  row = table(row, 'Phân khúc khách hàng và việc nên làm (toàn bộ lịch sử, ' + R.totalCustomers + ' khách có SĐT)',
    [2, 1, 1, 2, 2, 4],
    ['Phân khúc', 'Số khách', '% DT', '', 'Doanh thu', 'Nên làm gì'],
    R.segments.map(function (s) { return [s[0], s[1], s[4], bar(s[4]), s[3], s[9]]; }),
    ['@', INT, PCT, '@', MONEY, '@'], { barCol: 3, wrapCol: 5, rowHeight: 38 });
  sh.getRange(row - 1, 2, 1, 12).merge()
    .setValue('VIP: từ ' + SEG.VIP_ORDERS + ' đơn hoặc top ' + (SEG.VIP_TOP_SPEND * 100) + '% chi tiêu (từ 2 đơn). Trung thành: từ 2 đơn, mua trong ' + SEG.ACTIVE_DAYS + ' ngày. Nguy cơ rời bỏ: từ 2 đơn, quá ' + SEG.ACTIVE_DAYS + ' ngày. Khách mới: 1 đơn trong ' + SEG.NEW_DAYS + ' ngày.')
    .setFontSize(8).setFontColor(C.muted);
  row++;

  row = table(row, 'Top 10 sản phẩm theo doanh thu (trong kỳ)',
    [3, 2, 1, 2, 1, 2, 1],
    ['Sản phẩm', 'Danh mục', 'SL', 'Doanh thu', '% DT', '', 'Đặt riêng'],
    R.products.map(function (x) { return [x[1], x[2], x[3], x[4], x[5], bar(x[5] / (R.products[0] ? R.products[0][5] : 1)), x[6]]; }),
    ['@', '@', INT, MONEY, PCT, '@', PCT], { barCol: 5 });

  row = table(row, 'Top 10 khách hàng theo chi tiêu (toàn bộ lịch sử)',
    [3, 2, 1, 1, 2, 1, 2],
    ['Khách hàng', 'SĐT', 'Kênh', 'Số đơn', 'Tổng chi tiêu', 'Mua gần nhất', 'Phân khúc'],
    R.topCustomers.map(function (c) { return [c[0], c[1], c[2], c[3], c[4], c[5], c[6]]; }),
    ['@', '@', '@', INT, MONEY, DATE, '@']);

  charts.forEach(function (c) { sh.insertChart(c); });
  sh.setFrozenRows(3);
  sh.getRange(row, 1, Math.max(1, sh.getMaxRows() - row + 1), 14).setBackground(C.bg);
  sh.activate();
}

// Combo: gộp mọi cách phối màu về một sản phẩm combo khi làm báo cáo
function rpCombo_(l) {
  const cb = comboSku_(l['SKU']);
  if (cb) { l['SKU'] = cb.base; l['Tên SP'] = String(l['Tên SP']).replace(/\s*\([^()]*\)$/, ''); }
  return l;
}
