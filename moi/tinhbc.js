/* TỰ SINH từ apps-script/Report.gs bằng node tools/tinhbc.js. Đừng sửa tay */
const RPT = (() => {
const comboSku_ = comboSku;
const RP_HUY = 'Đã hủy';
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
function rpCombo_(l) {
  const cb = comboSku_(l['SKU']);
  if (cb) { l['SKU'] = cb.base; l['Tên SP'] = String(l['Tên SP']).replace(/\s*\([^()]*\)$/, ''); }
  return l;
}
return { computeReport_, rpCombo_ };
})();
