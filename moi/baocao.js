/* App mới · Báo cáo chủ shop. Số tổng hợp lấy từ getDashboard (như app cũ), chi tiết theo ngày tính từ danh sách đơn.
   Mỗi biểu đồ: 1 câu kết luận + hình + số. Một màu xanh, kỳ trước màu xám. */
let DPIN = LS.str('dash_pin'), DD = null, RG = 2, CA = '', CB = '', DWANT = '', DLOAD = false, DMSG = '', TM = 0;
const pc = (x, d = 0) => ((Number(x) || 0) * 100).toFixed(d).replace('.', ',') + '%';
const ngan = n => { n = Number(n) || 0; const a = Math.abs(n), f = (x, t) => x.toFixed(1).replace('.', ',').replace(',0', '') + t; return a >= 1e9 ? f(n / 1e9, ' tỷ') : a >= 1e6 ? f(n / 1e6, 'tr') : a >= 1e3 ? Math.round(n / 1e3) + 'k' : String(Math.round(n)); };
const RGS = ['Hôm nay', '7 ngày', 'Tháng này', 'Tháng trước', 'Tự chọn'];
function rangeOf() {
  const t = today(), d = dt(t);
  return [[t, t], [shift(t, -6), t], [t.slice(0, 8) + '01', t], [iso(new Date(d.getFullYear(), d.getMonth() - 1, 1)), iso(new Date(d.getFullYear(), d.getMonth(), 0))], [CA || shift(t, -29), CB || t]][RG];
}
/* Tính ngay trên máy từ danh sách đơn đã có (cùng công thức với Report.gs) nên bấm vào là hiện, không chờ.
   Máy chủ vẫn được hỏi ngầm khi đơn thay đổi; số của máy chủ về thì thay vào. */
let HS = '', HRAW = null, TINH = { k: '' };
function dauDon() { if (HRAW !== ORD_RAW) { HRAW = ORD_RAW; let h = 5381; for (let i = 0; i < HRAW.length; i++) h = (h * 33 ^ HRAW.charCodeAt(i)) >>> 0; HS = HRAW.length + '.' + h; } return HS; }   // đơn đổi gì là dấu này đổi
function dGet(k) { const x = LS.get('dash_cache', {})[k]; return x && x.dau === dauDon() ? x.d : null; }   // chỉ dùng số cũ khi đơn chưa đổi
function dPut(k, d, dau) { const m = LS.get('dash_cache', {}); m[k] = { t: Date.now(), d, dau }; Object.keys(m).sort((a, c) => m[c].t - m[a].t).slice(4).forEach(x => delete m[x]); LS.set('dash_cache', m); const n = LS.get('dash_nhom', {}); d.products.forEach(p => { n[p.sku] = p.cat; }); LS.set('dash_nhom', n); }
function tinhBC(a, c) {
  const k = [a, c, today(), dauDon(), POS_AT].join('|'); if (TINH.k === k) return TINH.d;
  const nhom = LS.get('dash_nhom', {}), cat = {}, dau = {}, ten = v => fold(String(v).split(/\s[-–]\s|\(/)[0]).trim(); P.forEach(p => { cat[p.sku] = p.cat || 'Khác'; dau[ten(p.name)] = cat[p.sku]; });
  const DON = [...ORDERS].sort((x, y) => x.ma < y.ma ? -1 : 1), lines = []; DON.forEach(o => (o.items || []).forEach(i => { const l = RPT.rpCombo_({ 'Mã đơn': o.ma, SKU: i.s, 'Tên SP': i.n, SL: i.q, 'Thành tiền': i.a, 'Ghi chú dòng': i.g }); if (!cat[l.SKU]) cat[l.SKU] = nhom[l.SKU] || dau[ten(i.n)] || 'Khác'; lines.push(l); }));   // món ngừng bán không có trong P: đoán nhóm theo tên
  const data = { lines, products: Object.keys(cat).map(x => ({ SKU: x, 'Danh mục': cat[x] })), customers: C.map(x => ({ 'Mã KH': x.ma, 'Tên KH': x.ten, 'SĐT': x.sdt, 'Địa chỉ': x.dc, 'Kênh': x.kenh })),
    orders: DON.filter(o => o.gio).map(o => ({ 'Mã đơn': o.ma, 'Ngày tạo': new Date(o.ngay + 'T' + o.gio + ':' + pad(Number(o.ma.slice(-3)) % 60)), 'Tên KH': o.ten, 'SĐT': o.sdt, 'Địa chỉ giao': o.dc, 'Giảm giá': o.giam, 'Phí ship': o.ship, 'Tổng': o.tong, 'Đã cọc': o.coc, 'Còn lại': o.conlai, 'Thanh toán': o.tt, 'Trạng thái': o.st, 'Kênh': o.kenh })) };
  const R = RPT.computeReport_(data, new Date(a + 'T12:00'), new Date(c + 'T12:00'), new Date()), SL = [[0, 9], [9, 12], [12, 14], [14, 18], [18, 21], [21, 24]], trong = new Set(R.cur.list.map(o => o.id)), rieng = {};
  lines.forEach(l => { if (!trong.has(l['Mã đơn'])) return; const x = rieng[cat[l.SKU]] = rieng[cat[l.SKU]] || [0, 0]; x[0]++; if (String(l['Ghi chú dòng'] || '').trim()) x[1]++; });
  const kpi = x => ({ receivable: 0, receivableCount: 0, ...x, list: undefined }), g = new Date(ORD_AT || Date.now());
  const d = { range: { fromIso: a, toIso: c }, updated: pad(g.getHours()) + ':' + pad(g.getMinutes()) + ', ' + pad(g.getDate()) + '/' + pad(g.getMonth() + 1), cur: kpi(R.cur), prev: kpi(R.prev), months: R.months, totalCustomers: R.totalCustomers,
    heat: [1, 2, 3, 4, 5, 6, 0].map(w => SL.map(([x, y]) => R.cur.list.filter(o => o.dp.wd === w && o.dp.h >= x && o.dp.h < y).length)),
    channels: R.channels.map(x => ({ name: x[0], orders: x[1], rev: x[2], share: x[3], cust: x[5] })), categories: R.categories.map(x => ({ name: x[0], qty: x[1], rev: x[2], share: x[3], orders: x[4], custom: rieng[x[0]] ? rieng[x[0]][1] / rieng[x[0]][0] : 0 })),
    products: R.products.map(x => ({ sku: x[0], name: x[1], cat: x[2], qty: x[3], rev: x[4], share: x[5], custom: x[6] })), regions: R.regions.map(x => ({ name: x[0], orders: x[1], rev: x[2], share: x[3] })),
    segments: R.segments.map(x => ({ name: x[0], count: x[1], share: x[2], spend: x[3], spendShare: x[4], avg: x[5], avgOrders: x[6], kenh: x[7], cat: x[8], act: x[9] })), top: R.topCustomers.map(x => ({ name: x[0], phone: x[1], kenh: x[2], orders: x[3], spend: x[4], last: pad(x[5].getDate()) + '/' + pad(x[5].getMonth() + 1) + '/' + x[5].getFullYear(), seg: x[6] })) };
  TINH = { k, d }; return d;
}
function soLieu(a, c) {   // số đang hiện: của máy chủ nếu đơn chưa đổi từ lúc đó, không thì tính tại chỗ
  const cu = dGet(a + '|' + c); if (cu) return cu;
  if (HAS && P.length) { try { return tinhBC(a, c); } catch (e) { console.error(e); } }
  return DD && DD.range.fromIso === a && DD.range.toIso === c ? DD : null;
}
async function openReport(p) { const [a, c] = rangeOf(), dau = dauDon(), d = await api('getDashboard', a, c, p); DPIN = p; LS.put('dash_pin', p); dPut(a + '|' + c, d, dau); DD = d; }
async function loadReport() {
  if (!DPIN) return; const [a, c] = rangeOf(), k = a + '|' + c; DWANT = k;
  if (DLOAD || dGet(k)) return; DLOAD = true; DMSG = ''; const dau = dauDon();
  try { const d = await api('getDashboard', a, c, DPIN); DLOAD = false; dPut(k, d, dau); if (DWANT !== k) return loadReport(); DD = d; }
  catch (e) { DLOAD = false; if (/PIN|ma_pin_chu/.test(e.message)) { DPIN = ''; LS.del('dash_pin', 'dash_cache'); DD = null; pinErr = e.message; } else DMSG = 'Chưa tải được số mới: ' + e.message; }
  if (route === 'bao-cao' && !modal) again('nen');
}

/* ---- Mảnh ghép ---- */
const box = (t, note, body, foot = '') => `<section class="rp"><h2>${t}</h2>${note ? `<p class="say">${note}</p>` : ''}${body}${foot ? `<p class="meta mt">${foot}</p>` : ''}</section>`;
const hon = (a, c, kieu) => {   // so với kỳ trước
  if (!c) return `<span class="meta">${a ? 'Kỳ trước chưa có' : 'Chưa có'}</span>`;
  const d = (a - c) / c; if (Math.abs(d) < 0.005) return '<span class="meta">Bằng kỳ trước</span>';
  if (d > 3) return `<span class="up">Gấp ${Math.round(a / c)} lần</span> <span class="meta">kỳ trước</span>`;
  return `<span class="${(d > 0) === (kieu !== 'nguoc') ? 'up' : 'neg'}">${d > 0 ? '▲' : '▼'} ${pc(Math.abs(d))}</span> <span class="meta">so với kỳ trước</span>`;
};
const hbar = (l, max) => `<div class="hb">${l.map(x => `<div><div class="pair"><span>${esc(x.n)}</span><b>${x.v}</b></div><div class="track"><i style="width:${Math.max(1.5, 100 * x.k / (max || 1)).toFixed(1)}%"></i></div>${x.s ? `<p class="meta">${x.s}</p>` : ''}</div>`).join('')}</div>`;
const tron = v => { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 3 ? 3 : n <= 5 ? 5 : 10) * p; };
/* Cột đứng. l = [{lb: nhãn trục, v, p: kỳ trước, tip}]; chạm cột nào thì dòng trên hiện số cột đó */
function cols(id, l, f, tick) {
  const top = tron(Math.max(...l.map(x => Math.max(x.v, x.p || 0)), 0));
  return `<div class="ch" id="${id}"><div class="read" aria-live="polite">Chạm vào cột để xem số</div><div class="plot"><div class="yl"><span>${f(top)}</span><span>${f(top / 2)}</span><span>0</span></div><div class="cs">${l.map((x, i) => `<button type="button" data-tip="${esc(x.tip)}" aria-label="${esc(x.tip)}"><i style="height:${(100 * x.v / top).toFixed(1)}%"></i>${x.p !== undefined ? `<u style="bottom:${(100 * x.p / top).toFixed(1)}%"></u>` : ''}</button>`).join('')}</div><div class="xl">${l.map((x, i) => `<span>${tick(i) ? esc(x.lb) : ''}</span>`).join('')}</div></div></div>`;
}
const legend = a => `<div class="lg">${a.map(([c, t]) => `<span><i class="${c}"></i>${t}</span>`).join('')}</div>`;

/* ---- Các khối ---- */
const good = o => o.st !== 'Đã hủy';
const inR = (a, c) => ORDERS.filter(o => good(o) && o.ngay >= a && o.ngay <= c);
function byDay(a, c) {
  let n = Math.round((dt(c) - dt(a)) / 864e5) + 1, tua = a; if (n < 7) { tua = shift(c, -6); n = 7; }   // xem 1 ngày thì vẽ 7 ngày gần nhất cho có cái so
  const T1 = {}; ORDERS.filter(good).forEach(o => { T1[o.ngay] = (T1[o.ngay] || 0) + o.tong; });
  const buoc = n > 62 ? 7 : 1, l = [];
  for (let i = 0; i < n; i += buoc) {
    let v = 0, p = 0; const d = shift(tua, i), e = shift(tua, Math.min(n - 1, i + buoc - 1));
    for (let j = i; j <= Math.min(n - 1, i + buoc - 1); j++) { v += T1[shift(tua, j)] || 0; p += T1[shift(tua, j - n)] || 0; }
    l.push({ d, v, p, lb: dm(d), tip: (buoc > 1 ? dm(d) + ' đến ' + dm(e) : WEEK[wd(d)] + ' ' + dm(d)) + ': ' + money(v) + ' · kỳ trước ' + money(p) });
  }
  const co = l.filter(x => x.v > 0), max = co.length ? co.reduce((x, y) => y.v > x.v ? y : x) : null, tb = co.length ? co.reduce((s, x) => s + x.v, 0) / co.length : 0;
  const say = !max ? 'Chưa có đơn nào trong thời gian này.' : buoc > 1 ? `Tuần cao nhất bắt đầu ${dm(max.d)}: <b>${money(max.v)}</b>.` : `Cao nhất là ${WEEK[wd(max.d)].toLowerCase()} ${dm(max.d)}: <b>${money(max.v)}</b>${co.length > 2 ? ', gấp ' + (max.v / tb).toFixed(1).replace('.', ',') + ' lần ngày có đơn bình thường' : ''}. Có ${co.length}/${l.length} ngày ra đơn.`;
  const k = Math.ceil(l.length / (l.length > 7 ? 5 : 7));
  return box(buoc > 1 ? 'Doanh thu từng tuần' : 'Doanh thu từng ngày', say, cols('c1', l, ngan, i => i % k === 0) + legend([['g', 'Kỳ này'], ['x', 'Cùng ngày kỳ trước']]));
}
function months(d) {
  const M = d.months, ten = ['Doanh thu', 'Số đơn', 'Khách'], key = ['rev', 'orders', 'cust'][TM], f = TM ? n => fmt(n) : ngan, day = dt(today()), last = M[M.length - 1], pre = M[M.length - 2] || { rev: 0 };
  const dim = new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate(), uoc = last.rev / day.getDate() * dim;
  const say = !last.rev ? 'Tháng này chưa có doanh thu.' : day.getDate() < 5 ? `Mới đầu tháng, đã được <b>${ngan(last.rev)}</b>. Tháng trước ${ngan(pre.rev)}.` : pre.rev ? `Giữ nhịp này, tháng này được khoảng <b>${ngan(uoc)}</b>, ${uoc > pre.rev * 3 ? 'gấp ' + Math.round(uoc / pre.rev) + ' lần tháng trước' : (uoc >= pre.rev ? 'hơn' : 'kém') + ' tháng trước ' + pc(Math.abs(uoc - pre.rev) / pre.rev)}.` : `Giữ nhịp này, tháng này được khoảng <b>${ngan(uoc)}</b>.`;
  return box('12 tháng gần đây', say, tabs(ten, TM, 'tm') + cols('c2', M.map(m => ({ lb: 'T' + +m.label.slice(0, 2), v: m[key], tip: 'Tháng ' + m.label + ': ' + (TM ? fmt(m[key]) + (TM === 1 ? ' đơn' : ' khách') : money(m.rev)) })), f, i => (M.length - 1 - i) % 2 === 0));
}
function newOld(d) {
  const M = d.months.slice(-6).filter((m, i, a) => a.slice(0, i + 1).some(x => x.cust)), top = tron(Math.max(...M.map(m => m.cust), 1)), S = M.reduce((s, m) => [s[0] + m.newCus, s[1] + m.cust], [0, 0]); if (!S[1]) return '';
  const l = M[M.length - 1], cu = l.cust - l.newCus;
  return box('Khách mới và khách quay lại', l.cust ? `Tháng này <b>${cu} trong ${l.cust} khách</b> là khách cũ quay lại.${cu / l.cust < 0.25 ? ' Còn ít, nên nhắn lại những người đã mua.' : ''}` : 'Tháng này chưa có khách.',
    `<div class="hb">${M.map(m => `<div><div class="pair"><span>Tháng ${+m.label.slice(0, 2)}</span><span><b>${m.newCus}</b> mới · <b>${m.cust - m.newCus}</b> cũ</span></div><div class="track two2"><i style="width:${(100 * m.newCus / top).toFixed(1)}%"></i><i class="l" style="width:${(100 * (m.cust - m.newCus) / top).toFixed(1)}%"></i></div></div>`).join('')}</div>` + legend([['g', 'Khách mới'], ['l', 'Quay lại']]));
}
function channels(d) {
  const l = d.channels.filter(x => x.orders); if (!l.length) return '';
  const ro = l.filter(x => !/^chưa/i.test(x.name)), dau = ro[0] || l[0], tb = ro.filter(x => x.orders >= 5 && x.name !== 'Khác').map(x => ({ ...x, tb: x.rev / x.orders })).sort((a, c) => c.tb - a.tb)[0];
  return box('Kênh nào ra tiền', `<b>${esc(dau.name)}</b> mang về ${pc(dau.share)} doanh thu.${tb && tb.name !== dau.name && tb.tb > dau.rev / dau.orders * 1.1 ? ` Khách từ ${esc(tb.name)} mua đơn lớn nhất, trung bình ${money(tb.tb)}.` : ''}`, hbar(l.map(x => ({ n: x.name, v: money(x.rev), k: x.rev, s: `${x.orders} đơn · trung bình ${money(x.rev / x.orders)}` })), l[0].rev));
}
function products(d) {
  const l = d.products.slice(0, 8); if (!l.length) return ''; const s = l.slice(0, 3).reduce((x, y) => x + y.share, 0);
  return box('Món bán chạy', `${l.length > 3 ? 'Ba món đầu' : 'Các món này'} chiếm <b>${pc(s)}</b> tiền hàng.`, hbar(l.map(x => ({ n: x.name, v: money(x.rev), k: x.rev, s: `Bán ${x.qty} cái · ${pc(x.share)} tiền hàng` })), l[0].rev));
}
function categories(d) {
  const l = d.categories.slice(0, 6); if (l.length < 2) return ''; const r = [...l].filter(x => x.orders > 1).sort((a, c) => c.custom - a.custom)[0];
  return box('Theo nhóm hàng', `<b>${esc(l[0].name)}</b> đứng đầu với ${pc(l[0].share)} tiền hàng.${r && r.custom > 0.2 ? ` ${esc(r.name)} hay được đặt riêng nhất, ${pc(r.custom)} có ghi chú thêu hoặc chọn vải.` : ''}`, hbar(l.map(x => ({ n: x.name, v: pc(x.share), k: x.share, s: `${x.qty} cái · ${money(x.rev)}` })), l[0].share));
}
function sizes(a) {
  if (a.length < 3) return ''; const M = [[0, 1e5, 'Dưới 100k'], [1e5, 2e5, '100k đến 200k'], [2e5, 3e5, '200k đến 300k'], [3e5, 5e5, '300k đến 500k'], [5e5, 1e12, 'Trên 500k']].map(([x, y, n]) => { const l = a.filter(o => o.tong >= x && o.tong < y); return { n, c: l.length, r: l.reduce((s, o) => s + o.tong, 0) }; });
  const tot = a.reduce((s, o) => s + o.tong, 0) || 1, top = [...M].sort((x, y) => y.c - x.c)[0], to = M.slice(3).reduce((s, x) => [s[0] + x.c, s[1] + x.r], [0, 0]);
  return box('Khách thường mua bao nhiêu', `Nhiều nhất là đơn <b>${top.n.toLowerCase()}</b> (${pc(top.c / a.length)} số đơn).${to[0] ? ` Đơn từ 300k chỉ ${pc(to[0] / a.length)} số đơn nhưng góp ${pc(to[1] / tot)} doanh thu.` : ''}`, hbar(M.map(x => ({ n: x.n, v: x.c + ' đơn', k: x.c, s: pc(x.r / tot) + ' doanh thu' })), top.c));
}
function combos(a) {
  const co = a.filter(o => o.km > 0 || (o.items || []).some(i => comboSku(i.s) || /^combo/i.test(i.n))), ko = a.filter(o => !co.includes(o)); if (co.length < 2 || ko.length < 2) return '';
  const tb = l => l.reduce((s, o) => s + o.tong, 0) / l.length, x = tb(co), y = tb(ko);
  return box('Combo có giúp bán thêm không', Math.abs(x - y) < 0.05 * y ? 'Đơn có combo và đơn thường <b>gần bằng nhau</b>. Combo giúp chốt đơn chứ chưa làm khách mua nhiều hơn.' : x > y ? `Đơn có combo lớn hơn đơn thường <b>${money(x - y)}</b>. Đáng để gợi ý combo cho khách mua lẻ.` : `Đơn có combo đang nhỏ hơn đơn thường ${money(y - x)}. Combo hút khách mua ít, chưa kéo giá trị đơn lên.`, hbar([{ n: 'Đơn có combo', v: money(x), k: x, s: `${co.length} đơn, ${pc(co.length / a.length)} số đơn` }, { n: 'Đơn không combo', v: money(y), k: y, s: ko.length + ' đơn' }], Math.max(x, y)), 'Giá trị trung bình mỗi đơn trong kỳ.');
}
function heat(d) {
  const S = ['0–9h', '9–12h', '12–14h', '14–18h', '18–21h', '21–24h'], N = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']; let m = 0, bi = 0, bj = 0, tot = 0;
  d.heat.forEach((r, i) => r.forEach((v, j) => { tot += v; if (v > m) { m = v; bi = i; bj = j; } })); if (!tot) return '';
  const ca = S.map((_, j) => d.heat.reduce((s, r) => s + r[j], 0)), g = ca.indexOf(Math.max(...ca));
  return box('Khách hay đặt lúc nào', `Đông nhất là <b>${S[bj]} ${WEEK[bi].toLowerCase()}</b>. Tính cả tuần thì ${S[g]} chiếm ${pc(ca[g] / tot)} số đơn, nên đăng bài trước giờ đó.`, `<div class="heat"><span></span>${S.map(s => `<small>${s}</small>`).join('')}${d.heat.map((r, i) => `<small>${N[i]}</small>${r.map(v => `<b class="${v / m > 0.5 ? 'd' : ''}" style="background:${v ? `rgb(70 116 53 / ${(0.13 + 0.87 * v / m).toFixed(2)})` : '#f3f4f3'}">${v || ''}</b>`).join('')}`).join('')}</div>`);
}
function people(d) {
  const l = d.segments.filter(s => s.count), r = d.segments.find(s => s.name === 'Có nguy cơ rời bỏ'), v = d.segments.find(s => s.name === 'VIP'); if (!l.length) return '';
  const max = Math.max(...l.map(s => s.count));
  return box('Khách của shop là ai', `${v && v.count ? `<b>${v.count} khách VIP</b> (${pc(v.share)} số khách) góp ${pc(v.spendShare)} doanh thu.` : ''}${r && r.count ? ` ${r.count} khách quen lâu chưa quay lại, nên nhắn hỏi thăm.` : ''}` || `${d.totalCustomers} khách có số điện thoại.`, hbar(l.map(s => ({ n: s.name, v: s.count + ' khách', k: s.count, s: `${money(s.spend)} · ${esc(s.act)}` })), max), 'Tính từ trước tới nay, không theo kỳ đang chọn.') +
    (d.top.length ? box('Khách mua nhiều nhất', '', `<div class="rows">${d.top.slice(0, 6).map((x, i) => `<div class="pair"><span><b>${i + 1}. ${esc(x.name || x.phone)}</b><br><span class="meta">${x.orders} đơn · gần nhất ${esc(x.last)}</span></span><b>${money(x.spend)}</b></div>`).join('')}</div>`, 'Tính từ trước tới nay.') : '');
}
const regions = d => { const l = d.regions.filter(x => !/^chưa/i.test(x.name)).slice(0, 6); return l.length < 2 ? '' : box('Khách ở đâu', `<b>${esc(l[0].name)}</b> nhiều nhất, ${pc(l[0].share)} doanh thu.`, hbar(l.map(x => ({ n: x.name, v: x.orders + ' đơn', k: x.rev, s: money(x.rev) })), Math.max(...l.map(x => x.rev))), 'Lấy theo phần cuối của địa chỉ giao.'); };
function stock() {   // còn đủ bán bao lâu, theo tốc độ 30 ngày qua
  const tu = shift(today(), -29), ban = {}; ORDERS.filter(o => good(o) && o.ngay >= tu).forEach(o => (o.items || []).forEach(i => (comboSku(i.s) || { parts: [i.s] }).parts.forEach(k => { ban[k] = (ban[k] || 0) + i.q; })));
  const l = P.filter(p => tracked(p) && !isCombo(p)).map(p => ({ p, b: ban[p.sku] || 0, ngay: ban[p.sku] ? Math.max(0, p.stock) / (ban[p.sku] / 30) : Infinity })).filter(x => x.p.stock <= 3 || x.ngay <= 21).sort((a, c) => a.ngay - c.ngay || a.p.stock - c.p.stock).slice(0, 8);
  if (!l.length) return box('Hàng sắp hết', 'Chưa có món nào sắp hết, kho đủ bán hơn 3 tuần.', ''); const het = l.filter(x => x.p.stock <= 0).length, g = l.filter(x => x.p.stock > 0 && x.ngay <= 7).length;
  return box('Hàng sắp hết', [het ? `<b>${het} món đã hết</b>.` : '', g ? `<b>${g} món</b> sẽ hết trong 1 tuần nếu bán đều như tháng qua, nên may thêm trước.` : '', !het && !g ? `${l.length} món nên để ý trong 3 tuần tới.` : ''].filter(Boolean).join(' '), `<div class="rows">${l.map(x => `<div class="pair"><span><b>${esc(x.p.name)}</b><br><span class="meta">Tháng qua bán ${x.b} cái</span></span><span class="right"><b class="${x.p.stock <= 0 || x.ngay <= 7 ? 'neg' : ''}">${x.p.stock <= 0 ? 'Hết hàng' : 'Còn ' + x.p.stock}</b><br><span class="meta">${x.p.stock > 0 && x.ngay < 999 ? 'đủ ' + Math.max(1, Math.round(x.ngay)) + ' ngày' : ''}</span></span></div>`).join('')}</div>`, 'Chỉ tính hàng bán ra; món khách chọn màu bằng ghi chú có thể lệch.');
}
function pReport() {
  if (!DPIN) return head('Báo cáo') + keypad(true) + nav(3);
  const [a, c] = rangeOf(), d = soLieu(a, c), top = `<div class="chips">${RGS.map((x, i) => b(x, 'rg:' + i, 'chip ' + (i === RG ? 'on' : ''))).join('')}</div>`;
  if (!d) return head('Báo cáo') + top + `<main class="list">${DMSG ? empty('Chưa tải được', esc(DMSG), b('Thử lại', 'rg:' + RG)) : '<div class="spinner"></div><p class="center meta">Đang tính số liệu…</p>'}</main>` + nav(3);
  const u = d.cur, p = d.prev, o = inR(a, c), kpi = (t, v, s) => `<div class="kpi"><span>${t}</span><b>${v}</b><p>${s}</p></div>`;
  return head('Báo cáo', icon('pin', 'lock', 'Khóa báo cáo', 'soft')) + top + `<main class="list"><div class="cards">
    <section class="rp hero2"><span>Doanh thu ${RG === 4 ? '' : RGS[RG].toLowerCase() + ', '}${a === c ? dm(a) : dm(a) + ' đến ' + dm(c)}</span><div class="huge">${money(u.rev)}</div><p>${hon(u.rev, p.rev)}</p></section>
    <div class="kpis">${kpi('Số đơn', fmt(u.orders), hon(u.orders, p.orders))}${kpi('Trung bình mỗi đơn', money(u.aov), hon(u.aov, p.aov))}${kpi('Còn phải thu', money(u.receivable), `<span class="meta">${u.receivableCount} đơn chưa giao</span>`)}${kpi('Khách mới', fmt(u.newCus), `<span class="meta">trong ${u.customers} khách mua</span>`)}</div>
    ${byDay(a, c)}${stock()}${months(d)}${channels(d)}${products(d)}${sizes(o)}${combos(o)}${heat(d)}${newOld(d)}${categories(d)}${people(d)}${regions(d)}
    <p class="meta px">Cập nhật ${esc(d.updated)}. Doanh thu gồm phí ship và phần chưa thu, không tính đơn hủy${u.cancel ? ` (${u.cancel} đơn hủy)` : ''}.</p></div></main>` + nav(3);
}
