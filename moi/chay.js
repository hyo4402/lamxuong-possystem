/* App mới · nối nút bấm với màn hình, và khởi động */
const PAGES = { 'tao-don': () => rong() ? pBan() : pShop(), 'them-mon': () => rong() ? pBan() : pShop(), gio: () => rong() ? pBan() : pReview(), 'sua-don': () => rong() ? pBan() : pReview(), bill: pBill, lich: pCal, 'lich-tuan': pCal, 'lich-ngay': pCal, 'don-hang': pOrders, 'chi-tiet': pDetail, 'bao-cao': pReport, pin: pPin };
const AFTER = { bill: afterBill, 'bao-cao': () => { const k = rangeOf().join('|') + dauDon(); if (DPIN && !(DKEY === k && Date.now() - DAT < 60000)) { DKEY = k; DAT = Date.now(); loadReport(); } } };
let DAT = 0, DKEY = '', RK = {};
const ACT = {
  nav(r) { if (E && Object.keys(changes()).length) return confirmBox('Bỏ các thay đổi?', 'Bạn đang sửa đơn mà chưa lưu.', 'leave:' + r, 'Bỏ', 'Sửa tiếp'); ACT.leave(r); }, leave(r) { E = null; if (r === 'lich') LATE = false; go(r); },
  go(r, x) { go(r); }, close: closeSheet, quick, parse() { const t = $('#raw').value.trim(); if (!t) return $('#raw').focus(); fillQuick(t); },
  review() { go(E ? 'sua-don/' + E.ma : 'gio'); }, more() { go(E ? 'them-mon' : 'tao-don'); },
  // sản phẩm
  cat(i) { CAT = cats()[i]; const x = $('.chips').scrollLeft; again(); $('.chips').scrollLeft = x; $('main').scrollTop = 0; }, clearCat() { CAT = 'Tất cả'; Q = ''; again(); },
  item(i) { tapItem(+i); },
  mon(i, j) { SEL.pick[i] = SEL.g.combo[i].v[j]; drawPick(); },
  dim(i, j) { const g = SEL.g, d = g.dims[i], o = d.opts[j]; SEL.pick[d.f] = o; if (!matchV(g, SEL.pick).length) { const v = matchV(g, { [d.f]: o }), k = v.find(p => !isOut(p)) || v[0]; g.dims.forEach(z => { if (SEL.pick[z.f] !== undefined) SEL.pick[z.f] = z.f === 'sku' ? k.sku : k[z.f] || ''; }); } drawPick(); },
  selQty(n) { SEL.qty = Math.max(1, SEL.qty + +n); drawPick(); }, add: addPick,
  swap(i) { const x = cur().items[i], c = comboSku(x.sku), g = G.find(y => y.v.some(p => p.sku === (c ? c.base : x.sku))); if (g) openPick(g, +i); },
  qty(i, n) { const x = cur().items[i]; x.qty = Math.max(1, x.qty + +n); keep(); again(); }, remove(i) { cur().items.splice(i, 1); keep(); again(); },
  // khách
  client(s) { const c = C.find(x => x.sdt === s), o = cur(); o.sdt = s; if (E) { o.ten = c.ten || o.ten; o.dc = c.dc || o.dc; } else { ['ten', 'dc', 'kenh'].forEach(k => { o[k] = ''; }); o.auto = {}; } keep(); again(); if (!E) phoneChanged(); },
  useOld(s) { const c = C.find(x => x.sdt === s); setF('ten', c.ten || ''); setF('dc', c.dc || ''); if (c.kenh) setF('kenh', c.kenh); $('#khac').innerHTML = ''; keep(); },
  maxPts() { D.diem = calcNew(D).maxPts; keep(); again(); },
  // giao hàng, tiền
  hen(n) { cur().hen = shift(today(), +n); keep(); again(); },
  mode(i) { D.mode = ['', 'req', 'paid'][i]; if (D.mode && !D.pct && !D.coc) D.pct = 50; keep(); again(); },
  pct(n) { if (!D.mode) D.mode = 'req'; D.pct = +n; if (!+n) D.coc = 0; keep(); again(); if (!+n) $('[data-field="coc"]').focus(); },
  full() { E.coc = calcEdit(E, E.goc).tong; again(); },
  save() { save(); }, saveNoDate() { save(true); }, pickDate() { closeSheet(); const e = $('[data-field="hen"]'); e.scrollIntoView({ block: 'center' }); e.focus(); try { e.showPicker(); } catch (x) {} },
  reset() { if (!D.items.length && !D.sdt && !D.ten && !D.dc && !D.note) return ACT.fresh(); confirmBox('Làm lại từ đầu?', 'Các món và thông tin đang nhập sẽ bị xóa.', 'fresh', 'Xóa hết'); }, fresh() { D = newDraft(); NOTICE = CUS = ''; QS++; LK++; LS.del('moi_draft'); go('tao-don'); },
  // đơn
  detail(ma) { BACK = route; go('chi-tiet/' + ma); }, next(ma) { const o = findOrder(ma), i = STS.indexOf(o.st); if (i > -1 && i < 3) setStatus(ma, STS[i + 1]); },
  undo() { const u = UNDO; UNDO = null; if (u) setStatus(u.ma, u.st, true); },
  status() { const o = findOrder(arg); sheet('Trạng thái đơn', `<div class="stack">${STS.map((s, i) => b(s + (o.st === s ? ic('check') : ''), 'setSt:' + i, 'choice full ' + (o.st === s ? 'selected' : '') + (i === 4 ? ' danger' : ''))).join('')}</div>`); },
  setSt(i) { const o = findOrder(arg); if (+i === 4 && o.st !== STS[4]) return confirmBox('Hủy đơn này?', 'Hàng trong đơn được cộng lại vào kho. Đơn vẫn còn trong danh sách, mở lại lúc nào cũng được.', 'huy', 'Hủy đơn'); closeSheet(); setStatus(arg, STS[i]); }, huy() { setStatus(arg, STS[4]); },
  edit() { if (!P.length) return toast('Đang tải sản phẩm, thử lại sau vài giây'); if (findOrder(arg).km === undefined) { loadOrders(); return toast('Đang tải bản mới của đơn, thử lại sau vài giây'); } go('sua-don/' + arg); },
  cancelEdit() { const ma = E.ma; if (!Object.keys(changes()).length) return go('chi-tiet/' + ma, true); confirmBox('Bỏ các thay đổi?', 'Những gì vừa sửa sẽ không được lưu.', 'drop', 'Bỏ', 'Sửa tiếp'); }, drop() { go('chi-tiet/' + E.ma, true); },
  delete() { const o = findOrder(arg); confirmBox('Xóa hẳn đơn này?', `Đơn của ${esc(o.ten || o.ma)} sẽ bị xóa khỏi Google Sheet, không lấy lại được trong app.${o.coc > 0 ? ' <b class="neg">Khách đã trả ' + money(o.coc) + ' cho đơn này.</b>' : ''} Khách đổi ý thì nên chuyển sang Đã hủy.`, 'destroy', 'Xóa hẳn', 'Giữ lại'); },
  destroy() { const ma = arg; SEQ++; ORDERS = ORDERS.filter(o => o.ma !== ma); keepOrders(); LXQ.del(ma); syncBar(); go(BACK, true); toast('Đã xóa đơn ' + ma); },
  pay() { const o = findOrder(arg); sheet('Khách trả thêm', `<div class="stack"><p>Còn thu <b>${money(o.conlai)}</b>. Khách chuyển khoản bằng mã QR thì app tự ghi, đừng nhập lại ở đây.</p>${field('Số tiền vừa nhận (đ)', 'extra', o.conlai, 'money')}</div>`, b('Đã nhận tiền', 'paid', 'primary full')); },
  paid() { const o = findOrder(arg), n = num($('#overlay [data-field="extra"]').value); if (!n || n > o.conlai) return toast('Số tiền phải từ 1đ đến ' + money(o.conlai), '', '', true); const coc = o.coc + n; push({ ...o, coc, conlai: Math.max(0, o.tong - coc), ttt: coc >= o.tong ? 'Đã thanh toán' : 'Đã cọc' }, { coc, cocCu: o.coc }); closeSheet(); again(); toast('Đã ghi nhận ' + money(n)); },
  filter() { moKhoang(() => F, filterSheet, false); }, fst(i) { F.st = ['', ...STS][i]; filterSheet(); }, fby(k) { F.by = k; filterSheet(); },
  applyF() { if (F.a && F.b && F.a > F.b) [F.a, F.b] = [F.b, F.a]; LIM = 25; closeSheet(); again(); $('main').scrollTop = 0; }, clearF() { F = { st: '', by: 'ngay', a: '', b: '' }; OQ = ''; LIM = 25; closeSheet(); again(); }, moreO() { LIM += 25; again(); }, ov(i) { OV = +i; LS.set('moi_ov', OV); LIM = 25; again(); $('main').scrollTop = 0; }, sort(k) { SORT = SORT.k !== k ? { k, d: 1 } : SORT.d > 0 ? { k, d: -1 } : { k: '', d: 1 }; again(); },
  // lịch
  view(i) { LATE = false; go(CAL[i], true); }, day(d) { DAY = d; LATE = false; again(); $('.cards').scrollTop = 0; }, late() { LATE = !LATE; again(); $('.cards').scrollTop = 0; }, all() { ALL = !ALL; LATE = false; again(); },
  move(n) { if (route === 'lich') { const d = dt(DAY); d.setDate(1); d.setMonth(d.getMonth() + +n); DAY = iso(d); if (DAY.slice(0, 7) === today().slice(0, 7)) DAY = today(); } else DAY = shift(DAY, (route === 'lich-tuan' ? 7 : 1) * n); LATE = false; again(); },
  // bill
  png(e) { exportBill('png', e); }, pdf(e) { exportBill('pdf', e); }, share(e) { exportBill('share', e); }, drive: saveDrive,
  // báo cáo, PIN
  rg(i) { i = +i; if (i === 4) { const [a, c] = rangeOf(); RK = { a, b: c }; return moKhoang(() => RK, () => sheet('Chọn ngày xem báo cáo', `<div class="stack">${oKhoang()}</div>`, b('Xem báo cáo', 'rgo', 'primary full'), 'rk'), true); } RG = i; DAT = 0; again(); },
  rgo() { CA = RK.a; CB = RK.b; RG = 4; DAT = 0; closeSheet(); again(); },
  kmo() { KN.mo = !KN.mo; KN.ve(); }, kthang(n) { KN.th = doiThang(KN.th, n); KN.ve(); }, knhanh(a, z) { Object.assign(KN.o(), { a, b: z }); KN.cho = false; KN.th = z.slice(0, 8) + '01'; KN.ve(); },
  kngay(d) { const o = KN.o(); if (KN.cho) { if (d < o.a) o.a = d; else o.b = d; KN.cho = false; } else { o.a = o.b = d; KN.cho = true; } KN.ve(); },
  tm(i) { TM = +i; again(); }, lock() { DPIN = ''; DD = null; LS.del('dash_pin', 'dash_cache'); pinErr = ''; pin = ''; again(); }, pin: pinKey
};
document.addEventListener('click', e => {
  if (e.target === O) return closeSheet();
  const tip = e.target.closest('[data-tip]'); if (tip) { const c = tip.closest('.ch'); c.querySelectorAll('.on').forEach(x => x.classList.remove('on')); tip.classList.add('on'); c.querySelector('.read').textContent = tip.dataset.tip; return; }
  const el = e.target.closest('[data-do]');
  if (el) {
    if (el.disabled) return; const s = el.dataset.do, i = s.indexOf(':'), k = i < 0 ? s : s.slice(0, i), v = i < 0 ? [] : k === 'go' || k === 'detail' ? [s.slice(i + 1)] : s.slice(i + 1).split(':');
    if (!['add', 'undo'].includes(k) && T.contains(el)) T.innerHTML = '';
    return ACT[k](...(v.length ? v : [el]));
  }
  const t = e.target.closest('[data-ma]'); if (t && !e.target.closest('a') && !String(getSelection())) ACT.detail(t.dataset.ma);
});
/* Lịch chọn ngày trên máy tính */
document.addEventListener('focusin', e => { if (e.target.classList.contains('ngay')) moNgay(e.target); });
document.addEventListener('click', e => { if (!NG && e.target.classList.contains('ngay')) moNgay(e.target); });
document.addEventListener('focusout', e => { if (NG && NG.el === e.target) dongNoi(); });
document.addEventListener('scroll', e => { if (NG && e.target.contains && e.target.contains(NG.el)) veNoi(); }, true);
window.addEventListener('resize', () => { if (NG) veNoi(); });
document.addEventListener('mousedown', e => { if (NG && NG.ds && !e.target.closest('#noi')) dongNoi(); });
$('#noi').addEventListener('mousedown', e => e.preventDefault());   // con trỏ vẫn ở ô ngày
$('#noi').addEventListener('click', e => {
  const x = e.target.closest('[data-ng]'); if (!x || !NG) return; const g = x.dataset.ng, el = NG.el;
  if (NG.ds) { const { ds, xong } = NG; dongNoi(); return xong(ds[+g]); }
  if (g === '1' || g === '-1') { NG.th = doiThang(NG.th, g); return veNoi(); }
  el.value = g ? dmy(g) : ''; dongNoi(); el.dispatchEvent(new Event('change', { bubbles: true }));
});
document.addEventListener('keydown', e => {
  if (!NG || !NG.ds) return; const l = [...document.querySelectorAll('#noi button')], i = l.indexOf(document.activeElement);
  if (e.key === 'Escape') dongNoi(); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : l.length - 1) + l.length) % l.length].focus(); }
});
/* Bảng đơn: ô chọn (trạng thái, kênh, ngày…) bấm 1 lần là mở, ô chữ bấm 2 lần như Google Sheet */
document.addEventListener('click', e => {
  const td = e.target.closest('.bang td'); if (!td || (ED && ED.td === td) || e.target.closest('button')) return; document.querySelectorAll('.bang .o').forEach(x => x.classList.remove('o')); td.classList.add('o'); CHON = (td.parentNode.dataset.row || '') + (td.dataset.c || '');
  if (['st', 'kenh', 'tt', 'hen'].includes(td.dataset.c)) moO(td);
});
document.addEventListener('dblclick', e => { const td = e.target.closest('.bang td'); if (td) moO(td); });
document.addEventListener('focusout', e => { if (ED && ED.td.contains(e.target) && document.hasFocus()) dongO(true); });
document.addEventListener('change', e => { if (ED && ED.td.contains(e.target) && (e.target.tagName === 'SELECT' || e.target.classList.contains('ngay') || (e.target.type === 'date' && !ED.phim))) dongO(true); });   // ngày: chọn trên lịch thì lưu ngay, gõ phím thì chờ Enter hoặc bấm ra ngoài
document.addEventListener('keydown', e => { if (!ED || !ED.td.contains(e.target)) return; ED.phim = true; if (e.key === 'Escape') dongO(false); if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.tagName !== 'SELECT') { e.preventDefault(); dongO(true); } });
document.addEventListener('mouseover', e => { const t = e.target.closest('[data-tip]'); if (t && matchMedia('(hover: hover)').matches) t.closest('.ch').querySelector('.read').textContent = t.dataset.tip; });
document.addEventListener('focusin', e => { if (e.target.classList.contains('tien')) setTimeout(() => e.target.select(), 0); });
function tienGo(el) {   // tự thêm dấu chấm hàng nghìn, giữ vị trí con trỏ
  const c = el.selectionStart ?? el.value.length, truoc = el.value.slice(0, c).replace(/\D/g, '').replace(/^0+(?=\d)/, '').length, so = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 9);
  el.value = so && +so ? fmt(+so) : so; let p = 0, n = 0; while (p < el.value.length && n < truoc) { if (/\d/.test(el.value[p])) n++; p++; } try { el.setSelectionRange(p, p); } catch (x) {}
}
function onInput(e) {
  const el = e.target, k = el.dataset.field;
  if (el.id === 'q') { Q = el.value; ve($('.gallery'), gallery()); $('main').scrollTop = 0; return; }
  if (el.id === 'oq') { OQ = el.value; LIM = 25; $('#cards').innerHTML = orderBody(); $('main').scrollTop = 0; return; }
  if (!k) return; const tien = el.classList.contains('tien'); if (tien && e.type === 'input') tienGo(el);
  const ng = el.classList.contains('ngay'); let v = tien ? num(el.value) : el.value;
  if (ng) {   // đang gõ dở thì chờ, gõ xong mới nhận
    if (e.type === 'input' && v && !/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(v)) return;
    v = docNgay(v, k === 'hen'); if (e.type === 'change') { if (v === null) toast('Ngày chưa đúng, gõ kiểu 31/12/2026', '', '', true); else el.value = v ? dmy(v) : ''; } if (v === null) { if (e.type === 'change') el.value = ''; v = ''; }
    if (NG && NG.el === el && v) dongNoi();   // gõ đủ ngày rồi thì cất lịch, khỏi che nút Lưu
  }
  if (O.contains(el)) { if (k === 'selPrice') { SEL.price = v; $('#selSum').textContent = money(v * SEL.qty); } if (k === 'selNote') SEL.note = v; return; }
  const o = cur();
  if (k.includes('.')) { const [f, i] = k.split('.'); if (o.items[i]) o.items[i][f] = v; }
  else {
    if (o[k] === v && !(ng && e.type === 'change')) return; o[k] = v; if (o.auto && ['ten', 'dc', 'kenh'].includes(k)) o.auto[k] = false;
    if (k === 'sdt' || k === 'ten') { suggest(k); if (k === 'sdt') $('#acten').innerHTML = ''; else $('#acsdt').innerHTML = ''; }
    if (k === 'sdt' && !E) phoneChanged();
    if (k === 'diem') { const m = calcNew(D).maxPts; if (v > m) { o.diem = m; el.value = fmt(m); } }
  }
  keep(); sum(); if (k === 'hen' && e.type === 'change') {   // máy tính gõ ngày bằng phím: không vẽ lại, kẻo mất con trỏ giữa chừng
    if (rong()) document.querySelectorAll('[data-do^="hen:"]').forEach(x => x.classList.toggle('selected', v === shift(today(), +x.dataset.do.slice(4)))); else { el.blur(); again(); }
  }
}
document.addEventListener('input', onInput); document.addEventListener('change', onInput);
document.addEventListener('paste', e => { if (e.target.id === 'raw') setTimeout(() => { const t = $('#raw') && $('#raw').value; if (t && Q_PHONE.test(t)) fillQuick(t); }, 0); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal) closeSheet(); if (route === 'pin' || (route === 'bao-cao' && !DPIN)) { if (/^\d$/.test(e.key)) pinKey(e.key); if (e.key === 'Backspace') pinKey('x'); if (e.key === 'Enter') { e.preventDefault(); pinKey('ok'); } } });
// vuốt ngang trên lịch để sang tháng / tuần / ngày khác
let TX = 0, TY = 0;
document.addEventListener('touchstart', e => { TX = e.touches[0].clientX; TY = e.touches[0].clientY; }, { passive: true });
document.addEventListener('touchend', e => { if (!CAL.includes(route) || !e.target.closest('.top')) return; const x = e.changedTouches[0].clientX - TX, y = e.changedTouches[0].clientY - TY; if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5) ACT.move(x < 0 ? 1 : -1); }, { passive: true });

/* Khung app cao đúng bằng phần màn hình đang nhìn thấy, kể cả lúc bàn phím mở */
function fit() {
  const v = window.visualViewport; if (!v || Math.abs(v.scale - 1) > 0.01) return;
  const r = document.documentElement, cao = Math.min(v.height, window.innerHeight, r.clientHeight || 1e4), go = /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || ''), cu = r.classList.contains('kb'), kb = go && matchMedia('(pointer: coarse)').matches && screen.height - cao > screen.height * 0.3;
  r.style.setProperty('--vh', cao + 'px'); r.style.setProperty('--vt', v.offsetTop + 'px'); r.classList.toggle('kb', kb);
  if (kb && !cu) setTimeout(() => { const e = document.activeElement; if (e && e.dataset && e.dataset.field) e.scrollIntoView({ block: 'center' }); }, 60);
}
if (window.visualViewport) ['resize', 'scroll'].forEach(k => visualViewport.addEventListener(k, fit));
['resize', 'orientationchange', 'pageshow', 'focusin', 'focusout'].forEach(k => window.addEventListener(k, () => { fit(); setTimeout(fit, 350); }));
document.addEventListener('visibilitychange', () => { if (!document.hidden) { fit(); setTimeout(fit, 350); } });
fit(); [100, 600, 1500].forEach(t => setTimeout(fit, t));   // lúc mới mở, vài máy báo sai chiều cao trong chốc lát

(async function boot() {
  const p = LS.get('pos_cache', null), o = LS.get('orders_cache', null);
  if (PIN && p && p.d && p.d.products) { applyPos(p.d, p.stale ? 0 : p.t); }
  if (PIN && o && Array.isArray(o.d)) { ORDERS = o.d; ORD_RAW = JSON.stringify(o.d); ORD_AT = o.t; HAS = true; }
  D.items = D.items.filter(l => { const c = comboSku(l.sku); return !P.length || (c ? [c.base, ...c.parts] : [l.sku]).every(bySku); });
  syncBar();
  if (PIN && !P.length) {   // lần đầu trên máy này
    V.innerHTML = '<div class="spinner"></div><p class="center meta">Đang tải sản phẩm…</p>';
    try { const d = await api('getInitData', PIN); applyPos(d); LS.set('pos_cache', { t: Date.now(), d }); }
    catch (e) { if (/Sai mã PIN/.test(e.message)) { needPin(e.message); return; } V.innerHTML = `<main class="pad">${empty('Chưa mở được app', esc(e.message), '<button type="button" class="btn" onclick="location.reload()">Thử lại</button>')}</main>`; return; }
  }
  render(); if (!PIN) return;
  loadOrders(); LXQ.pump(); if (Date.now() - POS_AT > 60000) loadPos(); setTimeout(() => { loadQr().catch(() => {}); loadLibs().catch(() => {}); new Set(P.filter(p => p.img).map(p => nhe(p.img))).forEach(u => { new Image().src = u; }); }, 2500);   // tải sẵn ảnh các màu để popup hiện ngay
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') ['sw.js', '../sw.js'].forEach(f => navigator.serviceWorker.register(f).catch(() => {}));   // ../sw.js: icon cài từ trước mở được khi mất mạng
