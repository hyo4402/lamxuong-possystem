/* App mới · các màn hình. Thiết kế: nền trắng, 1 màu xanh, mỗi đơn 1 thẻ có thanh tiêu đề */
const PATHS = {
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M6 6l12 12M6 18L18 6',back:'M20 12H4m7-7-7 7 7 7',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',next:'M4 12h16m-7-7 7 7-7 7',search:'M19 19l-4-4M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z',
  paste:'M9 5H6a2 2 0 0 0-2 2v13a1 1 0 0 0 1 1h11a2 2 0 0 0 2-2v-5M8 3h6v4H8zM8 12h4M8 16h6M19 3q0 5-4 5 4 0 4 5 0-5 4-5-4 0-4-5Z',bag:'M4 8h16l1 11q0 2-2 2H5q-2 0-2-2ZM8 10V7a4 4 0 0 1 8 0v3',new:'M4 8h16l1 11q0 2-2 2H5q-2 0-2-2ZM8 8V6a4 4 0 0 1 8 0v2M9.5 14.5h5m-2.5-2.5v5',
  cal:'M5 5h14a2 2 0 0 1 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18M8 14h1m3 0h1m3 0h.2M8 17h1m3 0h1',orders:'M5 21V4q0-1 1-1h12q1 0 1 1v17l-3.5-2-3.5 2-3.5-2ZM9 8h6m-6 4h6',chart:'M4 20h16M6 16v-5m6 5V4m6 12V8',check:'m4 12 5 5L20 6',trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',phone:'M6 3H4q-2 0-1 5a18 18 0 0 0 13 13q5 1 5-1v-4l-5-2-2 2q-4-2-6-6l2-2-2-5Z',filter:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zm6 10h4v4h-4z',edit:'m15 5 4 4M4 20l5-1L21 7l-4-4L5 15Z',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',share:'M12 15V3M7 8l5-5 5 5M7 11H4v10h16V11h-3',del:'M9 5H21v14H9l-7-7ZM12 9l6 6m-6 0 6-6',pin:'M6 10h12v11H6zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2',place:'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a8 5 0 0 1 16 0v2'};
const $ = s => document.querySelector(s), V = $('#view'), O = $('#overlay'), T = $('#toast');
const ic = n => `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="${PATHS[n]}"/></svg>`;
const b = (txt, act, c = 'btn', extra = '') => `<button type="button" class="${c}" data-do="${esc(act)}" ${extra}>${txt}</button>`;
const icon = (n, a, label, c = '') => b(ic(n), a, 'icon ' + c, `aria-label="${esc(label)}"`);
const call = o => o.sdt ? `<a class="icon soft" href="tel:${esc(o.sdt)}" aria-label="Gọi ${esc(o.ten || o.sdt)}">${ic('phone')}</a>` : '';
const head = (t, r = '') => `<header><h1>${t}</h1>${r}</header>`;
const back = (t, a, r = '') => `<header class="back">${icon('back', a, 'Quay lại')}<h1>${t}</h1>${r}</header>`;
const nav = k => `<nav>${[['new', 'Tạo đơn', 'tao-don'], ['cal', 'Lịch giao', 'lich'], ['orders', 'Đơn hàng', 'don-hang'], ['chart', 'Báo cáo', 'bao-cao']].map(([i, t, r], j) => b(`<span>${ic(i)}</span>${t}`, 'nav:' + r, k === j ? 'active' : '', k === j ? 'aria-current="page"' : '')).join('')}</nav>`;
const tabs = (arr, k, a) => `<div class="tabs">${arr.map((x, i) => b(x, a + ':' + i, i === k ? 'sel' : '', `aria-pressed="${i === k}"`)).join('')}</div>`;
const empty = (t, s, a = '') => `<div class="empty"><h2>${t}</h2><p>${s}</p>${a}</div>`;
const line = (l, v, c = '') => `<div class="line ${c}"><span>${l}</span><strong>${v}</strong></div>`;
const searchBox = (id, v, ph) => `<div class="search">${ic('search')}<input type="search" id="${id}" aria-label="${ph}" placeholder="${ph}" autocomplete="off" value="${esc(v)}"></div>`;
/* Link dài trong ghi chú rút gọn thành "Mở link ..." */
const links = t => String(t).split(/["“”]?(https?:\/\/[^\s"“”<>]+)["“”]?/).map((x, i) => i % 2 ? `<a class="lk" href="${esc(x)}" target="_blank" rel="noopener">Mở link ${esc(x.split('/')[2])}</a>` : esc(x)).join('');
function field(label, k, val, type = 'text', ph = '', extra = '') {
  if (type === 'date' && CHUOT) return `<label>${label}${oNgay(val, `data-field="${k}" ${extra}`)}</label>`;
  const at = `data-field="${k}" placeholder="${esc(ph)}" ${extra}`;
  return `<label>${label}${type === 'area' ? `<textarea rows="2" ${at}>${esc(val)}</textarea>` : `<input ${at} type="${type === 'money' ? 'text' : type}" ${type === 'money' ? 'inputmode="numeric" maxlength="12" class="tien"' : 'autocomplete="off"'} value="${type === 'money' ? (val ? fmt(val) : '') : esc(val)}">`}</label>`;
}
const select = (label, k, val, arr, none) => `<label>${label}<select data-field="${k}">${none ? `<option value="">${none}</option>` : ''}${(val && !arr.includes(val) ? [val, ...arr] : arr).map(x => `<option ${val === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
const stepper = (n, a) => `<div class="stepper">${icon('minus', a + ':-1', 'Bớt một')}<b>${n}</b>${icon('plus', a + ':1', 'Thêm một')}</div>`;

/* ---------- Chọn ngày trên máy tính: lịch tiếng Việt, ngày/tháng/năm. Điện thoại vẫn dùng lịch có sẵn của máy ---------- */
const CHUOT = matchMedia('(pointer: fine)').matches;
const oNgay = (v, at = '') => `<input type="text" class="ngay" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="ngày/tháng/năm" value="${v ? dmy(v) : ''}" ${at}>`;
function docNgay(t, toi) {   // "5/1", "5-1-27", "05/01/2027" -> 2027-01-05; sai thì trả null. toi = ngày hẹn: thiếu năm mà đã qua lâu thì hiểu là năm sau
  t = String(t).trim(); if (!t) return ''; const m = t.match(/^(\d{1,2})[\/\-. ](\d{1,2})(?:[\/\-. ](\d{2}|\d{4}))?$/) || t.match(/^(\d\d)(\d\d)(\d{4})$/); if (!m) return null;
  let y = m[3] ? +m[3] + (m[3].length < 3 ? 2000 : 0) : +today().slice(0, 4); const f = n => y + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  if (!m[3] && toi && f() < shift(today(), -60)) y++;
  const s = f(), d = new Date(y, m[2] - 1, +m[1]); return y > 2019 && y < 2100 && d.getMonth() === m[2] - 1 && d.getDate() === +m[1] ? s : null;
}
const luoiNgay = (th, nut) => { const [y, m] = th.split('-').map(Number), n = new Date(y, m, 0).getDate(); return `<div class="luoi">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(x => `<small>${x}</small>`).join('')}${'<span></span>'.repeat(wd(th))}${Array.from({ length: n }, (_, i) => nut(shift(th, i), i + 1)).join('')}</div>`; };
const tenThang = th => `Tháng ${+th.slice(5, 7)}, ${th.slice(0, 4)}`, doiThang = (th, n) => { const [y, m] = th.split('-').map(Number); return iso(new Date(y, m - 1 + +n, 1)); };
/* Khung nổi #noi: lịch của 1 ô ngày { el, th }, hoặc danh sách chọn của ô trong bảng { el, ds, v, xong } */
let NG = null;
function moNgay(el) { NG = { el, th: (docNgay(el.value) || today()).slice(0, 8) + '01' }; veNoi(); }
function dongNoi() { NG = null; $('#noi').innerHTML = ''; $('#noi').className = ''; }
function veNoi() {
  const { el, th, ds } = NG, box = $('#noi'), chon = ds ? '' : docNgay(el.value), nut = (g, t, c = '') => `<button type="button" data-ng="${g}" class="${c}">${t}</button>`;
  box.className = ds ? 'ds' : ''; box.innerHTML = ds ? ds.map((x, i) => nut(i, (NG.st ? `<span class="tt${STS.indexOf(x)}">${esc(x)}</span>` : `<span>${esc(x) || 'Để trống'}</span>`) + (x === NG.v ? ic('check') : ''), x === NG.v ? 'chon' : '')).join('')
    : `<div class="pair">${nut('-1', ic('left'))}<b>${tenThang(th)}</b>${nut('1', ic('right'))}</div>${luoiNgay(th, (d, i) => nut(d, i, (d === chon ? 'chon ' : '') + (d === today() ? 'nay' : '')))}<div class="pair nhanh">${nut(today(), 'Hôm nay')}${nut(shift(today(), 1), 'Mai')}${nut('', 'Bỏ ngày')}</div>`;
  const r = el.getBoundingClientRect(), h = box.offsetHeight; box.style.left = Math.max(8, Math.min(r.left, innerWidth - box.offsetWidth - 8)) + 'px';
  box.style.top = (r.bottom + h + 12 > innerHeight && r.top > h + 12 ? r.top - h - 6 : Math.max(8, Math.min(r.bottom + 6, innerHeight - h - 8))) + 'px';
}
/* Một ô chọn 1 ngày hoặc cả khoảng (bộ lọc, báo cáo). KN.o() = nơi giữ a, b; KN.ve = vẽ lại tấm trượt */
let KN = null;
const moKhoang = (o, ve, mo) => { KN = { o, ve, mo, cho: false, th: (o().b || today()).slice(0, 8) + '01' }; ve(); };
function oKhoang() {
  const { a, b: z } = KN.o(), t = today(), chu = !a && !z ? 'Tất cả các ngày' : a === z ? dayName(a) + ', ' + dmy(a) : (a ? dmy(a) : '…') + ' đến ' + (z ? dmy(z) : '…'), nhanh = [['Hôm nay', t, t], ['7 ngày qua', shift(t, -6), t], ['Tháng này', t.slice(0, 8) + '01', shift(doiThang(t, 1), -1)]];
  return b(ic('cal') + `<span class="grow">${chu}</span>` + ic(KN.mo ? 'close' : 'right'), 'kmo', 'okhoang full ' + (KN.mo ? 'mo' : ''), `aria-expanded="${!!KN.mo}"`) + (KN.mo ? `<div class="lichk"><div class="pair">${icon('left', 'kthang:-1', 'Tháng trước')}<b>${tenThang(KN.th)}</b>${icon('right', 'kthang:1', 'Tháng sau')}</div>
    ${luoiNgay(KN.th, (d, i) => b(i, 'kngay:' + d, (d === a || d === z ? 'chon ' : a && z && d > a && d < z ? 'giua ' : '') + (d === a && a !== z ? 'dau ' : '') + (d === z && a !== z ? 'cuoi ' : '') + (d === t ? 'nay' : '')))}
    <p class="meta center">${KN.cho ? 'Bấm thêm ngày cuối nếu muốn lấy cả khoảng' : 'Bấm 1 ngày, hoặc bấm ngày đầu rồi ngày cuối'}</p><div class="three">${nhanh.map(([n, x, y]) => b(n, 'knhanh:' + x + ':' + y, 'btn ' + (a === x && z === y ? 'selected' : ''))).join('')}</div></div>` : '');
}

/* ---------- Ảnh ---------- */
const IMG = {};
const initials = s => String(s).trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
/* Ảnh Drive: xin thẳng bản JPEG 300px (~22KB). Để mặc định thì ảnh gốc PNG về tới 100-210KB. Phải khớp photo() ở sw.js */
const nhe = img => /^[-\w]{20,}$/.test(img.ref) ? 'https://lh3.googleusercontent.com/d/' + img.ref + '=w300-rj-l80' : img.src;
const pic = (img, name, c = '') => `<div class="art ${c}">${img ? `<img loading="lazy" alt="" src="${esc(nhe(img))}" data-alt="${esc(nhe(img) === img.src ? img.alt || '' : img.src)}" data-ref="${esc(img.ref)}" data-name="${esc(name)}" onerror="imgErr(this)">` : `<i>${esc(initials(name))}</i>`}</div>`;
function imgErr(el) {
  if (el.dataset.alt) { const a = el.dataset.alt; el.dataset.alt = ''; el.src = a; return; }
  const ref = el.dataset.ref, thua = () => { const i = document.createElement('i'); i.textContent = initials(el.dataset.name); i._s = el._s; el.replaceWith(i); };
  if (!ref || el.dataset.tried) return thua();
  el.dataset.tried = 1;
  if (IMG[ref]) el.src = IMG[ref]; else api('getImageData', ref).then(d => { if (!d) return thua(); IMG[ref] = d; el.src = d; }, thua);
}

/* Thay nội dung nhưng giữ lại các ảnh đã hiện, để ảnh không nháy mỗi lần vẽ lại */
function ve(el, html) {
  const cu = {}; el.querySelectorAll('.art img, .art i').forEach(x => { if (x._s) (cu[x._s] = cu[x._s] || []).push(x); });
  el.innerHTML = html;
  el.querySelectorAll('.art img').forEach(x => { const s = x.outerHTML, c = cu[s] && cu[s].shift(); if (c) x.replaceWith(c); else x._s = s; });
  if (NG && !NG.el.isConnected) dongNoi();
}

/* ---------- Thông báo, tấm trượt, chuyển màn ---------- */
let route = '', arg = '', modal = '', toastT = 0, UNDO = null, from = 'tao-don';
function toast(t, act = '', name = '', err = false) {
  clearTimeout(toastT); T.innerHTML = `<div class="toast ${err ? 'err' : ''}"><span>${esc(t)}</span>${act ? b(name, act, '') : ''}</div>`;
  toastT = setTimeout(() => { T.innerHTML = ''; }, act || err ? 6000 : 2800);
}
function sheet(title, html, foot = '', id = 'x') {
  const mo = $('#overlay .sheet'), lai = mo && id !== 'x' && modal === id; modal = id; V.inert = true;
  const h = `<section role="dialog" aria-modal="true" aria-label="${esc(title)}" class="sheet"><div class="bar"><h2>${esc(title)}</h2>${icon('close', 'close', 'Đóng')}</div><div class="scroll">${html}</div>${foot ? `<footer>${foot}</footer>` : ''}</section>`;
  if (!lai) return ve(O, h);
  const y = $('.sheet .scroll').scrollTop, a = document.activeElement, k = mo.contains(a) && a.dataset.do;   // đang mở sẵn (chọn màu, bộ lọc): chỉ thay ruột, khung đứng yên
  const t = document.createElement('template'); t.innerHTML = h; ve(mo, t.content.firstElementChild.innerHTML); $('.sheet .scroll').scrollTop = y;
  const n = k && [...mo.querySelectorAll('[data-do]')].find(x => x.dataset.do === k); if (n) n.focus({ preventScroll: true });
}
function closeSheet() { O.innerHTML = ''; if (NG && !NG.el.isConnected) dongNoi(); modal = ''; V.inert = false; SEL = null; }
const confirmBox = (title, copy, act, label, no = 'Quay lại') => sheet(title, `<p>${copy}</p>`, `<div class="two">${b(no, 'close')}${b(label, act, 'primary red')}</div>`);
/* Máy tính: menu bên trái, sản phẩm và đơn nằm cạnh nhau. Số 960 phải khớp @media trong kieu.css */
const WIDE = matchMedia('(min-width: 960px)'), rong = () => WIDE.matches;
/* Menu dưới có ở mọi màn (trừ lúc nhập PIN), để không lúc hiện lúc mất */
function trang() {
  const h = PAGES[route](); if (route === 'pin' || h.includes('<nav>')) return h;
  return h + nav(['gio', 'them-mon', 'tao-don'].includes(route) ? 0 : route !== 'bill' && CAL.includes(BACK) ? 1 : 2);
}
function go(r, rep = false) {
  const h = '#/' + r;
  if (location.hash !== h) history[rep ? 'replaceState' : 'pushState']({}, '', h);
  render(r);
}
function render(r) {
  if (r === undefined) r = decodeURIComponent(location.hash.replace(/^#\//, ''));
  [route, arg = ''] = r.split('/'); if (!PAGES[route]) route = 'tao-don';
  closeSheet(); T.innerHTML = '';
  if (!PIN) route = 'pin';
  if (route === 'sua-don' && !(E && E.ma === arg) && !startEdit(arg)) route = 'don-hang';
  if (route === 'them-mon' && !E) route = 'tao-don';
  if (!['sua-don', 'them-mon'].includes(route)) E = null;
  ve(V, trang()); fit();
  if (AFTER[route]) AFTER[route]();
}
function again(nen) {   // vẽ lại, giữ chỗ đang cuộn. nen = tải ngầm xong: đang gõ thì để yên
  if (nen && NG) return;
  if (nen && V.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.activeElement.type !== 'search') return;
  const CU = 'main, #cal .top, #cal .cards', cu = [...V.querySelectorAll(CU)].map(e => [e.scrollTop, e.scrollLeft]), h = $('.chips'), x = h ? h.scrollLeft : 0;
  ve(V, trang()); if (AFTER[route]) AFTER[route]();
  V.querySelectorAll(CU).forEach((e, i) => { [e.scrollTop, e.scrollLeft] = cu[i] || [0, 0]; }); if ($('.chips')) $('.chips').scrollLeft = x;
}
window.addEventListener('popstate', () => render());
WIDE.addEventListener('change', () => { if (route && !modal) again(); });

/* ---------- Đơn đang nhập ---------- */
const newDraft = () => ({ items: [], sdt: '', ten: '', dc: '', kenh: '', hen: '', note: '', tt: LISTS.THANH_TOAN[0], ship: 0, giam: 0, diem: 0, mode: '', pct: 0, coc: 0, rid: '', auto: {}, t: 0 });
let D = newDraft(), E = null, NOTICE = '', BUSY = false;   // E = bản đang sửa của đơn đã lưu
{ const d = LS.get('moi_draft', null); if (d && Date.now() - d.t < 12 * 36e5) D = { ...newDraft(), ...d }; else {   // đơn đang nhập dở bên app cũ thì mang sang
  const c = LS.get('pos_draft', null), f = c && c.f, coc = f ? num(f.coc) : 0;
  if (f && Date.now() - c.t < 12 * 36e5 && ((c.cart || []).length || f.sdt || f.ten)) { D = { ...newDraft(), items: c.cart || [], sdt: f.sdt || '', ten: f.ten || '', dc: f.dc || '', kenh: f.kenh || '', hen: f.hen || '', note: f.note || '', tt: f.tt || LISTS.THANH_TOAN[0], ship: num(f.ship), giam: num(f.giam), diem: num(f.diem), mode: coc ? c.coc === 'paid' ? 'paid' : 'req' : '', coc, rid: c.rid || '', t: c.t }; if (LS.set('moi_draft', D)) LS.del('pos_draft'); }
} }
const cur = () => E || D;
const tinh = () => E ? calcEdit(E, E.goc) : calcNew(D);
function keep(rid) { if (E) return; if (!rid) D.rid = ''; D.t = Date.now(); LS.set('moi_draft', D); }
const setF = (k, v) => { cur()[k] = v; const el = $(`[data-field="${k}"]`); if (el && el !== document.activeElement) el.value = el.classList.contains('tien') ? (v ? fmt(v) : '') : v; };

/* ---------- Tạo đơn: danh sách sản phẩm ---------- */
let CAT = 'Tất cả', Q = '';
const cats = () => ['Tất cả', ...new Set(G.map(g => g.cat))];
function gallery() {
  const q = fold(Q).split(' ').filter(Boolean), l = G.map((g, i) => [g, i]).filter(([g]) => (CAT === 'Tất cả' || g.cat === CAT) && q.every(w => g.hay.includes(w)));
  const co = {}; cur().items.forEach(x => { const k = (comboSku(x.sku) || { base: x.sku }).base; co[k] = (co[k] || 0) + x.qty; });
  return l.map(([g, i]) => {
    const n = g.v.reduce((s, p) => s + (co[p.sku] || 0), 0);
    const phu = g.out ? 'Hết hàng' : g.combo ? 'Chọn màu' : g.multi ? g.v.length + ' loại' : g.stock != null ? 'Còn ' + g.stock : '';
    return `<button type="button" class="product ${g.out ? 'sold' : ''}" data-do="item:${i}" ${g.out ? 'aria-disabled="true"' : ''}>${pic(g.img, g.name).replace(/<\/div>$/, (n ? `<span class="count">× ${n}</span>` : '') + (g.out ? '' : `<span class="add">${ic('plus')}</span>`) + '</div>')}
      <span class="name">${esc(g.name)}</span><span class="pair"><span class="price">${g.hi ? (g.lo !== g.hi ? 'từ ' : '') + money(g.lo) : 'Nhập giá'}</span><span class="stock">${phu}</span></span></button>`;
  }).join('') || empty('Không thấy món này', 'Thử tên khác hoặc xem tất cả sản phẩm.', b('Xem tất cả', 'clearCat'));
}
function pShop(ban) {
  const n = cur().items.reduce((s, x) => s + x.qty, 0);
  if (ban) return (E ? back('Sửa đơn ' + esc(E.ten || E.ma), 'cancelEdit') : head('Tạo đơn')) + `<div class="x">${searchBox('q', Q, 'Tìm sản phẩm')}</div><div class="chips">${cats().map((c, i) => b(esc(c), 'cat:' + i, 'chip ' + (c === CAT ? 'on' : ''))).join('')}</div><main class="gallery">${gallery()}</main>`;
  return (E ? back('Thêm món', 'go:sua-don/' + E.ma) : head('Tạo đơn', b(ic('paste') + 'Nhập nhanh', 'quick', 'pill'))) +
    `<div class="x">${searchBox('q', Q, 'Tìm sản phẩm')}</div><div class="chips">${cats().map((c, i) => b(esc(c), 'cat:' + i, 'chip ' + (c === CAT ? 'on' : ''))).join('')}</div>
    <main class="gallery">${gallery()}</main><footer class="cart">${b(ic('bag') + 'Xem đơn' + `<span class="bubble">${n}</span><span class="grow"></span><b>${money(tinh().tong)}</b>` + ic('right'), 'review', 'checkout')}</footer>${E ? '' : nav(0)}`;
}

/* ---------- Chọn màu / size / combo ---------- */
let SEL = null;   // { g, pick: {color,size} | [sp món 1, món 2], qty, price, note, at: vị trí món đang đổi }
const matchV = (g, pick) => g.v.filter(p => g.dims.every(d => pick[d.f] === undefined || (d.f === 'sku' ? p.sku : p[d.f] || '') === pick[d.f]));
const chosen = () => { const s = SEL; if (s.g.combo) return s.pick.every(Boolean) ? s.pick : null; const l = matchV(s.g, s.pick); return s.g.dims.every(d => s.pick[d.f] !== undefined) && l.length ? l[0] : null; };
function openPick(g, at = null) {
  const x = at === null ? null : cur().items[at], s = { g, at, qty: x ? x.qty : 1, note: '', price: x ? x.price : g.lo, pick: {} };
  if (g.combo) { const c = x && comboSku(x.sku); s.pick = g.combo.map((m, i) => (c && m.v.find(v => v.sku === c.parts[i])) || (m.v.length === 1 && !isOut(m.v[0]) ? m.v[0] : null)); }
  else { const p = x && bySku(x.sku); g.dims.forEach(d => { if (p) s.pick[d.f] = d.f === 'sku' ? p.sku : p[d.f] || ''; else if (d.opts.length === 1) s.pick[d.f] = d.opts[0]; }); }
  SEL = s; drawPick();
}
function drawPick() {
  const s = SEL, g = s.g, y = $('.sheet .scroll') ? $('.sheet .scroll').scrollTop : 0, c = chosen(), rieng = !g.hi;   // rieng = may theo yêu cầu, tự nhập giá
  const one = g.combo ? null : c, img = (one && ownImg(one)) || (g.combo && s.pick.map(ownImg).find(Boolean)) || g.img, gia = rieng ? s.price : one ? one.price : g.lo;
  if (!rieng && s.at === null) s.price = gia;
  const opt = (txt, act, on, off) => b(`<span class="grow">${esc(txt)}${off ? '<br>Hết hàng' : ''}</span>${on ? ic('check') : ''}`, act, 'choice ' + (on ? 'selected' : ''), `aria-pressed="${!!on}" ${off ? 'disabled' : ''}`);
  let body = '';
  if (g.combo) body = g.combo.map((m, i) => `<h3>${i + 1}. Màu ${esc(m.n)}</h3><div class="two">${m.v.map((v, j) => opt(comboLabel(v, P), `mon:${i}:${j}`, s.pick[i] === v, isOut(v))).join('') || '<p class="meta">Chưa có sản phẩm nào thuộc nhóm này</p>'}</div>`).join('');
  else if (g.multi) body = g.dims.map((d, i) => `<h3>${d.label}</h3><div class="two">${d.opts.map((o, j) => { const l = matchV(g, { ...s.pick, [d.f]: o }), l2 = l.length ? l : matchV(g, { [d.f]: o }); return opt(d.f === 'sku' ? bySku(o).name : o || 'Không ghi', `dim:${i}:${j}`, s.pick[d.f] === o, l2.every(isOut)); }).join('')}</div>`).join('');
  if (rieng) body += `<div class="stack">${field('Đơn giá (đ)', 'selPrice', s.price, 'money', 'Nhập giá')}</div>`;
  const thieu = g.combo ? g.combo.find((m, i) => !s.pick[i]) : g.dims.find(d => s.pick[d.f] === undefined);
  const con = one && tracked(one) ? `Còn ${one.stock}` : '';
  sheet(s.at !== null ? 'Đổi lựa chọn' : g.combo ? 'Chọn màu combo' : rieng ? 'Đặt may' : 'Chọn món', `<div class="row hero">${pic(img, g.name, 'big')}<div><h2>${esc(g.name)}</h2><div class="price">${gia ? money(gia) : 'Theo báo giá'}</div><p class="meta">${con}</p></div></div>${body}
    <div class="stack mt">${s.at === null ? field('Ghi chú món', 'selNote', s.note, 'area', 'Màu vải, chữ thêu…') : ''}</div><div class="pair mt"><strong>Số lượng</strong>${stepper(s.qty, 'selQty')}</div>`,
    b(thieu ? 'Chọn ' + esc(g.combo ? 'màu ' + thieu.n : thieu.label.toLowerCase()) : (s.at !== null ? 'Cập nhật' : 'Thêm vào đơn') + ` · <span id="selSum">${money(s.qty * (s.at !== null ? s.price : gia))}</span>`, 'add', 'primary full', thieu ? 'disabled' : ''), 'pick');
  $('.sheet .scroll').scrollTop = y;
}
function makeItem(p, mon) {   // mon = các món đã chọn trong combo
  if (mon) return { sku: p.sku + ' [' + mon.map(v => v.sku).join(' + ') + ']', name: p.name + ' (' + comboText(mon, P) + ')', title: p.name, vlabel: comboText(mon, P) };
  return { sku: p.sku, name: p.name, title: p.group && vLabel(p) ? p.group : p.name, vlabel: p.group ? vLabel(p) : '' };
}
function putItem(x) {
  const it = cur().items, same = it.find(y => y.sku === x.sku && y.note === x.note && y.price === x.price && y.name === x.name);
  if (same) same.qty += x.qty; else it.push(x);
  keep(); const n = it.filter(y => y.sku === x.sku).reduce((s, y) => s + y.qty, 0), p = bySku(x.sku);
  toast(p && tracked(p) && n > p.stock ? `Đã thêm. Kho chỉ còn ${p.stock} ${x.title}` : 'Đã thêm ' + x.title, rong() ? '' : 'review', 'Xem đơn');
}
function addPick() {
  const s = SEL, c = chosen(); if (!c) return;
  if (!s.g.hi && !s.price) return toast('Nhập giá cho món này');
  const x = { ...makeItem(s.g.combo ? s.g.v[0] : c, s.g.combo ? c : null), qty: s.qty, price: s.price, note: s.note.trim() };
  if (s.at !== null) { const cu = cur().items[s.at]; if (cu.sku !== x.sku && !s.g.combo) { const p0 = bySku(cu.sku); if (p0 && cu.price === p0.price) x.price = c.price; } cur().items[s.at] = { ...x, note: cu.note }; keep(); closeSheet(); again(); return toast('Đã cập nhật món'); }
  closeSheet(); putItem(x); const m = $('main').scrollTop; again(); $('main').scrollTop = m;
}
function tapItem(i) {
  const g = G[i]; if (g.out) return toast(g.combo ? 'Có món trong combo đã hết hàng' : 'Món này đã hết hàng');
  if (g.multi || g.combo || !g.hi) return openPick(g);
  putItem({ ...makeItem(g.v[0]), qty: 1, price: g.v[0].price, note: '' }); again();   // món chỉ có 1 loại: chạm là thêm luôn
}

/* ---------- Đơn đang tạo / sửa đơn ---------- */
const imgOf = x => { const c = comboSku(x.sku), p = bySku(c ? c.base : x.sku), v = c ? bySku(c.parts[0]) : p; return (v && ownImg(v)) || (p && p.img) || (v && (G.find(g => g.v.includes(v)) || {}).img) || null; };
const basket = o => o.items.map((x, i) => {
  const c = comboSku(x.sku), g = G.find(y => y.v.some(p => p.sku === (c ? c.base : x.sku))), doi = g && (g.combo || g.multi);
  return `<div class="stack ${i ? 'sep' : ''}"><div class="row">${pic(imgOf(x), x.title, 'thumb')}<div class="grow">${doi ? b(`<span><b class="h3">${esc(x.title)}</b><span class="meta">${esc(x.vlabel || 'Chọn màu')} ${ic('edit')}</span></span>`, 'swap:' + i, 'editItem') : `<b class="h3">${esc(x.title)}</b><p class="meta">${esc(x.vlabel)}</p>`}</div>${icon('trash', 'remove:' + i, 'Xóa ' + x.title, 'danger')}</div>
    <div class="pair">${stepper(x.qty, 'qty:' + i)}<div class="grow">${field('', 'price.' + i, x.price, 'money', 'Đơn giá', 'aria-label="Đơn giá"')}</div><b>đ</b></div>${field('', 'note.' + i, x.note, 'area', 'Ghi chú: màu vải, chữ thêu…', 'aria-label="Ghi chú món"')}</div>`;
}).join('') || '<p class="meta">Chưa có món nào trong đơn.</p>';
function amounts() {
  const c = tinh();
  return line('Tạm tính', money(c.tam)) + (c.km ? line('Ưu đãi' + (c.kmText ? ': ' + esc(c.kmText) : ''), '−' + money(c.km)) : '') + (c.hg ? line('Hạng ' + esc(c.hang) + (c.hangPct ? ' −' + c.hangPct + '%' : ''), '−' + money(c.hg)) : '') +
    (c.pd ? line(c.diem ? 'Dùng ' + c.diem + ' điểm' : 'Trừ điểm', '−' + money(c.pd)) : '') + (c.giam ? line('Giảm thêm', '−' + money(c.giam)) : '') + (c.ship ? line('Phí ship', money(c.ship)) : '') + line('Tổng cộng', money(c.tong), 'tong') +
    (c.canCoc ? line('Yêu cầu cọc', money(c.canCoc)) + line('Còn lại khi nhận hàng', money(c.tong - c.canCoc)) : '') + (c.coc ? line(E ? 'Khách đã trả' : 'Đã nhận cọc', money(c.coc)) + line('Còn thu', money(c.con)) : '');
}
let CUS = '';   // dòng cho biết khách mới / cũ
function tagHtml() {
  const c = calcNew(D), me = c.me; if (!me) return '';
  const l = [CUS || (C.some(x => x.sdt === normPhone(D.sdt)) ? 'Khách cũ' : 'Khách mới')];
  if (me.tier.name) l.push('Hạng ' + me.tier.name + (me.tier.pct ? ' giảm ' + me.tier.pct + '%' : ''));
  l.push(fmt(me.p) + ' điểm'); if (me.next && me.s) l.push('còn ' + money(me.next.min - me.s) + ' nữa lên ' + me.next.name);
  return `<p class="info">${l.map(esc).join(' · ')}</p>` + (me.p > 0 && c.maxPts ? `<div class="pair end"><div class="grow">${field('Dùng điểm (tối đa ' + fmt(c.maxPts) + ')', 'diem', D.diem, 'money', '0')}</div>${b('Dùng hết', 'maxPts')}</div>` : '');
}
const cocHtml = () => { const o = D, c = calcNew(o); return `<div class="pair"><h3>Tiền cọc</h3><b id="cocV">${money(c.canCoc || c.coc)}</b></div>${tabs(['Không cọc', 'Yêu cầu cọc', 'Đã nhận'], ['', 'req', 'paid'].indexOf(o.mode), 'mode')}
  <div class="four">${[30, 50, 100, 0].map(n => b(n === 100 ? 'Đủ' : n ? n + '%' : 'Tự nhập', 'pct:' + n, 'btn ' + (o.mode && o.pct === n ? 'selected' : ''), `aria-pressed="${!!o.mode && o.pct === n}"`)).join('')}</div>
  ${o.mode && !o.pct ? field('Số tiền cọc (đ)', 'coc', o.coc, 'money', 'Nhập tiền cọc') : ''}${o.mode === 'paid' ? '<p class="meta">Chỉ chọn "Đã nhận" khi khách đưa tiền mặt. Khách quét QR thì app tự ghi, chọn sẽ bị cộng 2 lần.</p>' : ''}`; };
const pBan = () => `<div class="ban" ${BUSY ? 'inert' : ''}><section class="trai">${pShop(true)}</section><section class="phai">${pReview(true)}</section></div>`;
function pReview(ban) {
  const o = cur(), c = tinh(), sua = !!E;
  return (ban ? `<header><h2>${sua ? 'Đơn đang sửa' : 'Đơn đang tạo'}</h2>${sua ? '' : b('Làm mới', 'reset', 'txt')}</header>` : back(sua ? 'Sửa đơn' : 'Đơn đang tạo', sua ? 'cancelEdit' : 'go:tao-don', sua ? '' : b('Làm mới', 'reset', 'txt'))) + `<main class="pad"><div class="stack">
    <section class="panel stack"><div class="pair"><h2>Món (${o.items.length})</h2>${ban ? '' : b(ic('plus') + 'Thêm món', 'more', 'txt')}</div>${ban && !o.items.length ? '<p class="meta">Bấm vào sản phẩm bên trái để thêm vào đơn.</p>' : basket(o)}</section>
    <section class="panel stack" id="khach"><div class="pair"><h2>Khách hàng</h2>${b(ic('paste') + 'Nhập nhanh', 'quick', 'pill')}</div><p class="notice" id="notice" role="status" ${NOTICE ? '' : 'hidden'}>${esc(NOTICE)}</p>
      ${field('Số điện thoại', 'sdt', o.sdt, 'tel', 'Gõ số hoặc tên khách cũ')}<div id="acsdt"></div><div id="tag">${sua ? '' : tagHtml()}</div>${field('Tên khách', 'ten', o.ten, 'text', 'Tên người nhận')}<div id="acten"></div>${field('Địa chỉ giao', 'dc', o.dc, 'area', 'Số nhà, đường, phường, tỉnh')}<div id="khac"></div>${select('Kênh', 'kenh', o.kenh, LISTS.KENH, 'Chọn kênh')}</section>
    <section class="panel stack"><h2>Giao hàng</h2>${field('Ngày hẹn giao', 'hen', o.hen, 'date')}<div class="four">${[['Hôm nay', 0], ['Mai', 1], ['3 ngày', 3], ['7 ngày', 7]].map(([t, n]) => b(t, 'hen:' + n, 'btn ' + (o.hen === shift(today(), n) ? 'selected' : ''))).join('')}</div>${field('Ghi chú đơn', 'note', o.note, 'area', 'Giờ nhận, gói quà, link mẫu…')}</section>
    <section class="panel stack"><h2>Thanh toán</h2>${select('Hình thức', 'tt', o.tt, LISTS.THANH_TOAN)}<div class="two">${field('Giảm thêm (đ)', 'giam', o.giam, 'money', '0')}${field('Phí ship (đ)', 'ship', o.ship, 'money', '0')}</div>
      <div class="stack" id="coc">${sua ? `<div class="pair end"><div class="grow">${field('Khách đã trả (đ)', 'coc', o.coc, 'money', '0')}</div>${b('Đã thu đủ', 'full')}</div>` : cocHtml()}</div><div id="amounts" class="sep">${amounts()}</div></section></div></main>
    <footer class="pair"><div><small>Tổng tiền</small><div class="big" id="total">${money(c.tong)}</div></div>${o.items.length ? b(BUSY ? 'Đang lưu…' : (sua ? 'Lưu thay đổi' : 'Lưu đơn') + ic('check'), 'save', 'primary', BUSY ? 'disabled' : '') : ban ? b((sua ? 'Lưu thay đổi' : 'Lưu đơn') + ic('check'), 'save', 'primary', 'disabled') : b('Chọn món' + ic('next'), 'more', 'primary')}</footer>`;
}
function sum() { if (!$('#total')) return; const c = tinh(); $('#total').textContent = money(c.tong); $('#amounts').innerHTML = amounts(); if ($('#cocV')) $('#cocV').textContent = money(c.canCoc || c.coc); }

/* ---------- Khách cũ: gợi ý, tự điền, hỏi máy chủ bản mới nhất ---------- */
let LK = 0, LKT = 0;
function suggest(k) {
  const v = cur()[k], q = fold(v), so = String(v).replace(/\D/g, ''), isNum = /^[\d\s.+\-]+$/.test(v), box = $('#ac' + k); if (!box) return;
  const l = v.trim().length < 2 || (isNum && so.length < 3) || C.some(c => c.sdt === normPhone(cur().sdt)) ? [] : C.filter(c => isNum ? c.sdt.includes(so.replace(/^84/, '0')) : fold(c.ten).includes(q)).slice(0, 5);
  box.innerHTML = l.map(c => b(`<span class="grow"><b>${esc(c.ten || '(chưa có tên)')}</b><br><span class="meta">${esc(c.sdt)} · ${c.sodon || 0} đơn</span></span>`, 'client:' + c.sdt, 'choice full')).join('');
}
function autoFill(c) {   // chỉ điền ô trống hoặc ô do máy điền; ô đã gõ tay thì chỉ gợi ý
  const o = cur(); ['ten', 'dc', 'kenh'].forEach(k => { if (!o[k] || (o.auto && o.auto[k])) { setF(k, (c && c[k]) || ''); if (o.auto) o.auto[k] = !!(c && c[k]); } });
  const khac = c && [['ten', c.ten], ['dc', c.dc]].some(([k, v]) => v && String(o[k]).trim() && String(o[k]).trim() !== String(v).trim());
  if ($('#khac')) $('#khac').innerHTML = khac ? `<div class="info pair"><span>Lần trước: <b>${esc(c.ten)}</b>${c.dc ? ', ' + esc(c.dc) : ''}</span>${b('Dùng', 'useOld:' + c.sdt, 'btn')}</div>` : '';
}
function phoneChanged() {
  const p = normPhone(D.sdt), seq = ++LK, c = p.length === 10 ? C.find(x => x.sdt === p) : null; clearTimeout(LKT); D.diem = 0;
  const ve = () => { if ($('#tag')) $('#tag').innerHTML = tagHtml(); sum(); };
  CUS = c ? 'Khách cũ, ' + c.sodon + ' đơn' : ''; autoFill(c); ve(); if (p.length !== 10) return;
  LKT = setTimeout(() => api('lookupCustomer', p, PIN).then(r => {
    if (seq !== LK || !r) return;
    LOY.map[r.sdt] = r.loy; const i = C.findIndex(x => x.sdt === r.sdt); if (r.c) { if (i > -1) C[i] = r.c; else C.push(r.c); }
    CUS = r.c ? 'Khách cũ, ' + r.c.sodon + ' đơn' : 'Khách mới'; autoFill(r.c); if (document.activeElement !== $('[data-field="diem"]')) ve();
  }, () => {}), 250);
}

/* ---------- Nhập nhanh ---------- */
let QS = 0;
const notice = t => { NOTICE = t; const n = $('#notice'); if (n) { n.textContent = t; n.hidden = !t; } };
async function quick() {
  let t = ''; try { t = (await navigator.clipboard.readText() || '').trim().slice(0, 1500); } catch (e) {}
  if (Q_PHONE.test(t)) return fillQuick(t);
  // không thấy SĐT thì chưa gửi đi đâu (có thể là mật khẩu, link…)
  sheet('Nhập nhanh', `<div class="stack"><p>${t ? 'Đoạn vừa copy không có số điện thoại.' : 'Không đọc được đoạn vừa copy.'} Bạn dán tin nhắn của khách vào ô dưới.</p><textarea id="raw" rows="5" maxlength="1500" aria-label="Tin nhắn của khách" placeholder="VD: Quỳnh 0900000001 Địa chỉ: 617, Lê Hồng Phong"></textarea></div>`, b('Điền thông tin khách', 'parse', 'primary full'), 'quick');
  $('#raw').focus();
}
function fillQuick(text) {
  const seq = ++QS, g = readQuick(text), o = cur();
  closeSheet(); if (E) { if (g.sdt) o.sdt = g.sdt; if (g.ten) o.ten = g.ten; if (g.dc) o.dc = g.dc; } else { Object.assign(o, g, { diem: 0 }); o.auto = {}; }
  NOTICE = 'Đã điền, AI đang đọc lại…'; keep(); go(E ? 'sua-don/' + E.ma : 'gio'); if (!E) phoneChanged();
  $('#khach').scrollIntoView({ block: 'start' });
  const moc = { sdt: o.sdt, ten: o.ten, dc: o.dc }, xong = why => {
    const thieu = [['sdt', 'số điện thoại'], ['ten', 'tên'], ['dc', 'địa chỉ']].filter(([k]) => !String(o[k]).trim()).map(x => x[1]);
    notice((why ? why + '. ' : '') + (thieu.length ? 'Chưa thấy ' + thieu.join(', ') + ' trong tin nhắn.' : why ? 'Máy đã tự điền, bạn xem lại giúp.' : 'Đã điền xong, bạn liếc lại nhé.'));
  };
  api('parseKhach', text).then(r => {
    if (seq !== QS || cur() !== o || o.sdt !== moc.sdt) return;   // đã sang đơn khác hoặc đã sửa SĐT
    ['ten', 'dc'].forEach(k => { if (r && r[k] != null && (o[k] === moc[k] || (o.auto && o.auto[k])) && (r[k] || !(o.auto && o.auto[k]))) { setF(k, r[k]); if (o.auto) o.auto[k] = false; } });
    if (r && r.sdt && r.sdt !== o.sdt) { setF('sdt', r.sdt); if (!E) phoneChanged(); } else if (!E) autoFill(C.find(c => c.sdt === o.sdt));
    keep(); xong();
  }, e => { if (seq === QS && cur() === o) xong(/AI/.test(e.message) ? e.message : 'Không gọi được AI'); });
}

/* ---------- Lưu ---------- */
async function save(khongHen) {
  if (BUSY) return;
  if (E) return saveEdit();
  const o = D, sdt = normPhone(o.sdt), focus = k => { const e = $(`[data-field="${k}"]`); if (e) { e.scrollIntoView({ block: 'center' }); e.focus(); } };
  if (o.sdt.trim() && sdt.length !== 10) { focus('sdt'); return toast('Số điện thoại chưa đúng, cần 10 số', '', '', true); }
  if (!o.hen && !khongHen) return sheet('Chưa chọn ngày hẹn giao', '<p>Đơn không có ngày hẹn thì sẽ không hiện trong Lịch giao.</p>', `<div class="two">${b('Lưu không hẹn', 'saveNoDate')}${b('Chọn ngày', 'pickDate', 'primary')}</div>`);
  if (o.mode && !o.pct && !o.coc) { focus('coc'); return toast('Nhập số tiền cọc, hoặc chọn Không cọc', '', '', true); }
  closeSheet(); const c = calcNew(o);
  if (!o.rid) o.rid = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  keep(true); BUSY = true; if (document.activeElement) document.activeElement.blur(); again();   // giữ rid: app bị tắt giữa chừng, bấm Lưu lại vẫn không tạo đơn trùng
  try {
    const bill = await api('createOrder', { customer: { sdt, ten: o.ten, dc: o.dc, kenh: o.kenh }, items: o.items.map(x => ({ sku: x.sku, qty: x.qty, price: x.price, note: x.note })), rid: o.rid,
      giam: c.giam, diem: c.diem, ship: c.ship, coc: c.coc || c.canCoc, cocMode: o.mode === 'paid' ? 'paid' : 'req', tt: o.tt, hen: o.hen, note: o.note }, PIN);
    BUSY = false;
    bill.items.forEach(i => (comboSku(i.sku) || { parts: [i.sku] }).parts.forEach(k => { const p = bySku(k); if (p && tracked(p)) p.stock -= i.qty; })); buildGroups();
    if (bill.sdt) { if (bill.loyalty) LOY.map[bill.sdt] = bill.loyalty; const k = C.find(x => x.sdt === bill.sdt); if (k) k.sodon++; else C.push({ ma: bill.maKH, ten: bill.ten, sdt: bill.sdt, dc: bill.dc, kenh: bill.kenh, sodon: 1 }); }
    if (!findOrder(bill.ma)) {
      const paid = bill.coc >= bill.tong && bill.tong > 0;
      ORDERS.unshift({ ma: bill.ma, ngay: today(), gio: new Date().toTimeString().slice(0, 5), hen: o.hen, st: STS[0], ttt: paid ? 'Đã thanh toán' : bill.coc ? 'Đã cọc' : 'Chưa thanh toán', ten: bill.ten || '', sdt: bill.sdt || '', dc: bill.dc || '', kenh: bill.kenh || '', tt: bill.tt, note: bill.note || '',
        giam: bill.giam + bill.km + bill.giamHang + bill.giamDiem, ship: bill.ship, tong: bill.tong, coc: bill.coc, conlai: bill.conlai, tam: bill.tamtinh, km: bill.km, kmText: bill.kmText, hang: bill.hang, hg: bill.giamHang, pd: bill.giamDiem, items: bill.items.map(i => ({ s: i.sku, n: i.name, q: i.qty, p: i.price, a: i.amount, g: i.note })) });
      SEQ++; keepOrders();
    }
    D = newDraft(); LS.del('moi_draft'); NOTICE = CUS = ''; QS++; LK++;
    BILLS[bill.ma] = bill; go('bill/' + bill.ma, true); toast('Đã lưu đơn ' + bill.ma);
  } catch (e) { BUSY = false; if (['gio', 'tao-don'].includes(route)) again(); toast('Chưa lưu được: ' + e.message, '', '', true); if (/Sai mã PIN/.test(e.message)) needPin(e.message); }
}
function startEdit(ma) {
  const o = findOrder(ma); if (!o) return false;
  E = { ma, goc: clone(o), items: fromLines(o.items), sdt: o.sdt, ten: o.ten, dc: o.dc, kenh: o.kenh, tt: o.tt, note: o.note, hen: o.hen, ship: o.ship, giam: tayOf(o), coc: o.coc }; NOTICE = '';
  return true;
}
function changes() {   // chỉ gửi ô đã đổi
  const p = {}, o = E.goc;
  if (itemsKey(E.items) !== itemsKey(fromLines(o.items))) p.items = toLines(E.items);
  ['ten', 'sdt', 'dc', 'note', 'hen', 'kenh', 'tt'].forEach(k => { if (String(E[k]).trim() !== String(o[k]).trim()) p[k] = String(E[k]).trim(); });
  if (E.ship !== o.ship) p.ship = E.ship; if (E.giam !== tayOf(o)) p.giam = E.giam;
  if (E.coc !== o.coc) { p.coc = E.coc; p.cocCu = o.coc; }
  return p;
}
function saveEdit() {
  const p = changes(), g = E.goc, c = calcEdit(E, g), loi = m => toast(m, '', '', true), ma = E.ma;
  if (!Object.keys(p).length) { go('chi-tiet/' + ma, true); return toast('Không có gì thay đổi'); }
  if (p.sdt) { p.sdt = normPhone(p.sdt); if (p.sdt.length !== 10) return loi('Số điện thoại cần đủ 10 số'); }
  if (p.sdt !== undefined && g.pd > 0) return loi('Đơn này đã trừ điểm của khách cũ nên không đổi SĐT được');
  const n = { ...(findOrder(ma) || g) };   // trạng thái mới nhất, chỉ đè ô vừa sửa
  ['ten', 'sdt', 'dc', 'note', 'hen', 'kenh', 'tt'].forEach(k => { if (p[k] !== undefined) n[k] = p[k]; });
  if (p.items || p.ship !== undefined || p.giam !== undefined || p.coc !== undefined) {
    Object.assign(n, { km: c.km, kmText: c.kmText, hg: c.hg, pd: c.pd, giam: c.km + c.hg + c.pd + E.giam, ship: E.ship, tong: c.tong, coc: E.coc, conlai: c.con, ttt: c.tong > 0 && E.coc >= c.tong ? 'Đã thanh toán' : E.coc > 0 ? 'Đã cọc' : 'Chưa thanh toán' });
    if (p.items) { n.tam = c.tam; n.items = toLines(E.items); }
  }
  E = null; push(n, p); go('chi-tiet/' + ma, true); toast('Đã sửa đơn');
}

/* ---------- Đổi đơn: màn hình đổi ngay, gửi ngầm ---------- */
function putOrder(o) { const i = ORDERS.findIndex(x => x.ma === o.ma); if (i < 0) return; ORDERS[i] = o; delete BILLS[o.ma]; keepOrders(); }
function push(o, p) { SEQ++; putOrder(o); LXQ.add(o.ma, p); syncBar(); }
function setStatus(ma, st, lui) {
  const o = findOrder(ma); if (!o || o.st === st) return;
  if (!lui) UNDO = { ma, st: o.st }; push({ ...o, st }, { st }); closeSheet(); again();
  toast((o.ten || ma) + ': ' + (lui ? 'đã trả lại ' : '') + st, lui ? '' : 'undo', 'Hoàn tác');
}
let AGAIN = false, WAITMSG = '';
function syncBar() {
  const n = LXQ.count(), off = !navigator.onLine, el = $('#offline');
  el.textContent = OLD ? OLD : off ? 'Mất mạng. Vẫn xem được, thay đổi sẽ tự gửi sau.' : n ? WAITMSG || 'Đang gửi lên Sheet…' : ''; el.hidden = !el.textContent;
}
window.addEventListener('lx-sync', e => {
  const x = e.detail; SEQ++;
  if (x.k === 'ok' && !x.order.xoa && !LXQ.count(x.ma)) { const was = findOrder(x.ma); if (was) { putOrder({ ...x.order, items: x.order.items || was.items }); if (['don-hang', 'lich', 'lich-tuan', 'lich-ngay', 'chi-tiet'].includes(route) && !modal) again('nen'); } }
  if (x.k === 'err') { AGAIN = true; toast('Đơn ' + x.ma + ' chưa lưu được: ' + x.msg, '', '', true); }
  if (x.k === 'pin') needPin('Nhập lại PIN để gửi các thay đổi đang chờ');
  WAITMSG = x.k === 'wait' ? (x.msg === 'Mạng yếu' ? 'Mạng yếu, thay đổi đã giữ trên máy' : 'Máy chủ đang bận, sẽ tự gửi lại') : ''; syncBar();
  if (AGAIN && !LXQ.count()) { AGAIN = false; loadOrders(); }
});
window.addEventListener('online', () => syncBar()); window.addEventListener('offline', () => syncBar());

/* ---------- Thẻ đơn ---------- */
const badge = o => `<span class="badge s${Math.max(0, STS.indexOf(o.st))}">${esc(o.st)}</span>`;
const NEXT = ['Bắt đầu may', 'May xong', 'Giao xong'];
const nextBtn = o => { const i = STS.indexOf(o.st); return i > -1 && i < 3 ? b((i ? ic('check') : '') + NEXT[i], 'next:' + o.ma, 'secondary') : b('Chi tiết' + ic('right'), 'detail:' + o.ma, 'txt'); };
const itemRow = i => `<div class="it"><b class="q">${i.q}</b><div><b class="n">${esc(i.n)}</b>${i.g ? `<p>${links(i.g)}</p>` : ''}</div></div>`;
function ticket(o, giao) {
  const who = b(esc(o.ten || '(chưa có tên)'), 'detail:' + o.ma, 'who'), tre = late(o);
  if (giao) return `<article class="ticket" data-ma="${o.ma}"><div class="top2">${who}${call(o)}</div><div class="st">${badge(o)}${tre ? `<b class="neg">Quá hẹn ${dm(o.hen)}</b>` : ''}</div>
    <div class="items">${(o.items || []).map(itemRow).join('') || '<p class="meta">Đơn này không có chi tiết món</p>'}</div>${o.note ? `<div class="noteBox">${links(o.note)}</div>` : ''}${o.dc ? `<div class="addr">${ic('place')}<span>${esc(o.dc)}</span></div>` : ''}
    <div class="foot"><div>${o.conlai > 0 ? `<small>Còn thu</small><b class="big2">${money(o.conlai)}</b>` : '<b class="big2">Đã trả đủ</b>'}</div>${nextBtn(o)}</div></article>`;
  return `<article class="ticket" data-ma="${o.ma}"><div class="top2">${who}<span class="sum">${money(o.tong)}</span></div>
    <p class="brief">${(o.items || []).map(i => `<b>${i.q}×</b> ${esc(i.n)}`).join(', ') || 'Không có chi tiết món'}</p>
    <div class="foot"><div>${badge(o)}<div class="${tre ? 'neg' : 'meta'}">${o.hen ? (tre ? 'Quá hẹn ' : 'Giao ') + dm(o.hen) : 'Chưa hẹn ngày'} · ${esc(o.ttt || 'Chưa thanh toán')}</div></div>${nextBtn(o)}</div></article>`;
}

/* ---------- Đơn hàng ---------- */
let OQ = '', LIM = 25, F = { st: '', by: 'ngay', a: '', b: '' };
const fOn = () => !!(F.st || F.a || F.b);
function listed() {
  const q = fold(OQ).split(' ').filter(Boolean), so = OQ.replace(/\D/g, '');
  return ORDERS.filter(o => (!F.st || o.st === F.st) && (!F.a || (o[F.by] && o[F.by] >= F.a)) && (!F.b || (o[F.by] && o[F.by] <= F.b)) &&
    (!q.length || (() => { const h = fold([o.ten, o.sdt, o.ma, ...(o.items || []).map(i => i.n)].join(' ')); return q.every(w => h.includes(w)) || (so.length > 2 && o.sdt.includes(so)); })()))
    .sort((x, y) => F.by === 'hen' && (F.a || F.b) ? x.hen.localeCompare(y.hen) || y.ma.localeCompare(x.ma) : y.ngay.localeCompare(x.ngay) || y.ma.localeCompare(x.ma));
}
function cards() {
  const a = listed(), k = F.by === 'hen' && (F.a || F.b) ? 'hen' : 'ngay', n = {}; a.forEach(o => { n[o[k]] = (n[o[k]] || 0) + 1; });
  const loc = [F.st, F.a || F.b ? (F.by === 'hen' ? 'giao ' : 'đặt ') + (F.a && F.a === F.b ? dm(F.a) : (F.a ? dm(F.a) : '…') + ' đến ' + (F.b ? dm(F.b) : '…')) : ''].filter(Boolean).join(', ');
  return (fOn() ? `<div class="pair px"><span><b>${a.length} đơn</b> · ${esc(loc)}</span>${b('Bỏ lọc', 'clearF', 'txt')}</div>` : '') +
    (a.slice(0, LIM).map((o, i, l) => (i && l[i - 1][k] === o[k] ? '' : `<div class="dayHead"><h2>${o[k] ? dayName(o[k]) + ', ' + dm(o[k]) : 'Chưa rõ ngày'}</h2><span>${n[o[k]]} đơn</span></div>`) + ticket(o)).join('') || (HAS ? empty('Không có đơn phù hợp', 'Thử đổi từ khóa hoặc bỏ bộ lọc.', b('Xem tất cả', 'clearF')) : '<div class="spinner"></div>')) + (a.length > LIM ? b('Xem thêm đơn', 'moreO', 'btn full') : '');
}
/* Kiểu xem Bảng: cột và thứ tự theo tab DonHang. ed = sửa ngay trong ô (gửi qua updateOrder như màn Sửa đơn);
   món, tiền, SĐT kéo theo tính lại nên chỉ sửa ở màn Sửa đơn */
let OV = LS.get('moi_ov', null), SORT = { k: '', d: 1 }, CHON = '';   // CHON = ô đang chọn, giữ qua mỗi lần vẽ lại
const bang = () => OV === null ? rong() : OV === 1;
const spText = o => (o.items || []).map(i => i.n + ' x' + i.q + (i.g ? ' (' + i.g + ')' : '')).join('; ');
const COLS = [['ma', 'Mã đơn'], ['ngay', 'Ngày tạo', 'd'], ['ttt', 'Trạng thái thanh toán'], ['ten', 'Tên KH', 't', 1], ['sdt', 'SĐT'], ['dc', 'Địa chỉ giao', 't', 1], ['sp', 'Sản phẩm', 't'], ['kenh', 'Kênh', 's', 1], ['tam', 'Tạm tính', 'n'], ['giam', 'Giảm giá', 'n'], ['ship', 'Phí ship', 'n'], ['tong', 'Tổng', 'n'], ['coc', 'Đã cọc', 'n'], ['conlai', 'Còn lại', 'n'], ['tt', 'Thanh toán', 's', 1], ['st', 'Trạng thái', 's', 1], ['hen', 'Ngày hẹn giao', 'd', 1], ['note', 'Ghi chú', 't', 1]].map(([k, t, l = '', sua]) => ({ k, t, l, sua }));
const giaTri = (o, k) => k === 'sp' ? spText(o) : k === 'ngay' ? o.ngay + ' ' + (o.gio || '') : o[k] ?? '';
function oBang(o, c) {
  const v = giaTri(o, c.k);
  if (c.k === 'ma') return b(esc(v), 'detail:' + o.ma, 'lk', 'title="Mở đơn"');
  if (c.k === 'ngay') return (o.ngay ? dmy(o.ngay) : '') + (o.gio ? ' ' + o.gio : '');
  if (c.k === 'hen') return v ? `<span class="${late(o) ? 'neg' : ''}">${dmy(v)}</span>` : '';
  return c.l === 'n' ? fmt(v || 0) : c.l === 't' ? `<div class="cat" title="${esc(v)}">${esc(v)}</div>` : c.k === 'st' ? `<span class="tt${STS.indexOf(v)}">${esc(v)}</span>` : esc(v);
}
function table() {
  const a = listed(), n = LIM * 8, that = a.filter(o => o.st !== 'Đã hủy'), tong = k => money(that.reduce((s, o) => s + (o[k] || 0), 0));
  if (SORT.k) a.sort((x, y) => { const p = giaTri(x, SORT.k), q = giaTri(y, SORT.k); return p === '' || q === '' ? (p === '') - (q === '') : SORT.d * (typeof p === 'number' ? p - q : SORT.k === 'st' ? STS.indexOf(p) - STS.indexOf(q) : String(p).localeCompare(String(q), 'vi')); });
  if (!a.length) return HAS ? empty('Không có đơn phù hợp', 'Thử đổi từ khóa hoặc bỏ bộ lọc.', b('Xem tất cả', 'clearF')) : '<div class="spinner"></div>';
  return `<table><thead><tr><th class="so"></th>${COLS.map(c => `<th class="c-${c.k} ${c.l}" ${SORT.k === c.k ? `aria-sort="${SORT.d > 0 ? 'ascending' : 'descending'}"` : ''}>${b(c.t + (SORT.k === c.k ? (SORT.d > 0 ? ' ▲' : ' ▼') : ''), 'sort:' + c.k, '')}</th>`).join('')}</tr></thead>
    <tbody>${a.slice(0, n).map((o, i) => `<tr data-row="${esc(o.ma)}" class="${o.st === 'Đã hủy' ? 'huy' : ''}"><td class="so">${i + 1}</td>${COLS.map(c => `<td class="c-${c.k} ${c.l} ${c.sua ? 'sua' : ''} ${CHON === o.ma + c.k ? 'o' : ''}" data-c="${c.k}">${oBang(o, c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    ${a.length > n ? b('Xem thêm đơn', 'moreO', 'btn them') : ''}<div class="cong"><span><b>${a.length}</b> đơn</span><span>Tổng <b>${tong('tong')}</b></span><span>Đã cọc <b>${tong('coc')}</b></span><span>Còn lại <b>${tong('conlai')}</b></span>${that.length < a.length ? '<span>không tính đơn hủy</span>' : ''}${fOn() ? b('Bỏ lọc', 'clearF', 'txt') : ''}</div>`;
}
let ED = null;   // ô đang sửa: { td, o, c, phim: đang gõ phím }
function moO(td) {
  const o = findOrder(td.parentNode.dataset.row), c = COLS.find(x => x.k === td.dataset.c); if (!o || !c || !c.sua || (ED && ED.td === td)) return;
  const v = o[c.k] || '', cu = td, ds = { st: STS, kenh: ['', ...LISTS.KENH], tt: LISTS.THANH_TOAN }[c.k];
  if (ds && CHUOT) { NG = { el: cu, ds: ds.includes(v) ? ds : [v, ...ds], v, st: c.k === 'st', xong: x => luuO(td, o, c, x) }; veNoi(); const n = $('#noi .chon'); if (n) n.focus({ preventScroll: true }); return; }
  ED = { td, o, c };
  td.innerHTML = ds ? `<select aria-label="${c.t}">${(ds.includes(v) ? ds : [v, ...ds]).map(x => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : c.k === 'hen' && CHUOT ? oNgay(v, `aria-label="${c.t}"`) : c.k === 'hen' ? `<input type="date" aria-label="${c.t}" value="${esc(v)}">` : `<textarea aria-label="${c.t}">${esc(v)}</textarea>`;
  const e = td.firstElementChild; e.focus(); if (e.classList.contains('ngay')) e.select(); else if (ds || c.k === 'hen') { try { e.showPicker(); } catch (x) {} } else e.setSelectionRange(e.value.length, e.value.length);
}
function dongO(luu) {
  if (!ED) return; const { td, c, o } = ED, e = td.firstElementChild, ng = e.classList.contains('ngay'), v = ng ? docNgay(e.value, true) : e.value.trim(), hong = c.k === 'hen' && e.validity.badInput; ED = null; if (NG) dongNoi();
  if (luu && v === null) toast('Ngày chưa đúng, gõ kiểu 31/12/2026', '', '', true);
  luuO(td, o, c, luu && v !== null && !hong && !(c.k === 'hen' && v && !/^20\d\d-/.test(v)) ? v : null);
}
function luuO(td, o0, c, v) {   // v = null: bỏ, vẽ lại như cũ
  const o = findOrder(o0.ma) || o0, doi = v !== null && v !== String(o0[c.k] || '').trim(); let n = o;
  if (doi && c.k === 'st') { td.innerHTML = oBang(o, c); if (v !== STS[4]) return setStatus(o.ma, v); arg = o.ma; return confirmBox('Hủy đơn này?', 'Hàng trong đơn được cộng lại vào kho. Đơn vẫn còn trong danh sách, mở lại lúc nào cũng được.', 'huy', 'Hủy đơn'); }
  if (doi) { n = { ...o, [c.k]: v }; push(n, { [c.k]: v }); toast('Đã sửa ' + c.t.toLowerCase() + ' của ' + (n.ten || n.ma)); }
  td.innerHTML = oBang(n, c);   // chỉ vẽ lại ô này, để cú bấm sang ô khác không bị mất
}
const orderBody = () => bang() ? table() : cards();
const pOrders = () => head('Đơn hàng', b(ic('filter') + 'Bộ lọc' + (fOn() ? ' •' : ''), 'filter', 'pill')) + `<div class="x pb row"><div class="grow">${searchBox('oq', OQ, 'Tên, số điện thoại, mã đơn, món')}</div><div class="kieu">${tabs(['Thẻ', 'Bảng'], bang() ? 1 : 0, 'ov')}</div></div><main class="list ${bang() ? 'khung' : ''}"><div class="${bang() ? 'bang' : 'cards'}" id="cards">${orderBody()}</div></main>` + nav(2);
const filterSheet = () => sheet('Lọc đơn hàng', `<div class="stack"><h3>Trạng thái</h3><div class="two">${['', ...STS].map((s, i) => b((s || 'Tất cả') + (F.st === s ? ic('check') : ''), 'fst:' + i, 'choice ' + (F.st === s ? 'selected' : ''))).join('')}</div>
  <h3>Ngày</h3><div class="two">${[['ngay', 'Theo ngày đặt'], ['hen', 'Theo ngày giao']].map(([k, t]) => b(t + (F.by === k ? ic('check') : ''), 'fby:' + k, 'choice ' + (F.by === k ? 'selected' : ''))).join('')}</div>${oKhoang()}</div>`, `<div class="two">${b('Bỏ lọc', 'clearF')}${b('Xem ' + listed().length + ' đơn', 'applyF', 'primary', 'id="fgo"')}</div>`, 'filter');

/* ---------- Lịch giao ---------- */
let DAY = today(), ALL = false, LATE = false;
const CAL = ['lich', 'lich-tuan', 'lich-ngay'];
function pCal() {
  const mode = CAL.indexOf(route), t = today(), D0 = dt(DAY), y = D0.getFullYear(), m = D0.getMonth(), first = mode ? shift(DAY, -wd(DAY)) : iso(new Date(y, m, 1));
  const a = ORDERS.filter(o => o.hen && o.st !== 'Đã hủy' && (ALL || !closed(o))), qua = ORDERS.filter(late).sort((x, z) => x.hen.localeCompare(z.hen));
  const thu = { 'Sẵn sàng giao': 0, 'Đang may': 1, 'Chờ xác nhận': 2 }, due = LATE ? qua : a.filter(o => o.hen === DAY).sort((x, z) => (thu[x.st] ?? 5) - (thu[z.st] ?? 5) || x.ma.localeCompare(z.ma));
  const con = due.filter(o => !closed(o)), label = mode === 0 ? `Tháng ${m + 1}, ${y}` : mode === 1 ? dm(first) + ' – ' + dmy(shift(first, 6)) : dayName(DAY) + ', ' + dmy(DAY);
  const n = mode ? 7 : new Date(y, m + 1, 0).getDate(), dem = {}; a.forEach(o => { (dem[o.hen] = dem[o.hen] || []).push(o); });
  const luoi = mode === 2 ? '' : `<div class="calendar">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(x => `<small>${x}</small>`).join('')}${mode ? '' : '<span></span>'.repeat(wd(first))}${Array.from({ length: n }, (_, i) => { const d = shift(first, i), l = dem[d] || []; return b(`${+d.slice(8)}<span class="dayCount ${l.some(late) ? 'late' : ''}">${l.length ? l.length + (l.length < 10 ? ' đơn' : '') : ''}</span>${rong() && l.length ? `<span class="tens">${l.slice(0, mode ? 12 : innerHeight < 800 ? 2 : 3).map(o => `<span class="${late(o) ? 'neg' : ''}">${esc(o.ten || o.ma)}</span>`).join('')}</span>` : ''}`, 'day:' + d, (d === DAY && !LATE ? 'picked ' : '') + (d === t ? 'today' : ''), `aria-label="${dm(d)}, ${l.length} đơn"`); }).join('')}</div>`;
  return head('Lịch giao', b('Hôm nay', 'day:' + t, 'pill')) + `<div class="x">${tabs(['Tháng', 'Tuần', 'Ngày'], mode, 'view')}</div><main class="list ${['doi', 'doi tuan', ''][mode]}" id="cal"><div class="x top"><div class="pair">${icon('left', 'move:-1', 'Trước')}<h3>${label}</h3>${icon('right', 'move:1', 'Sau')}</div>${luoi}
    <div class="pair sep0">${qua.length ? b(ic('clock') + qua.length + ' quá hẹn', 'late', 'danger') : '<small>Không có đơn quá hẹn</small>'}${b((ALL ? 'Tất cả' : 'Chưa giao') + ic('filter'), 'all', 'txt')}</div></div>
    <div class="cards"><div class="pair px"><div><h2>${LATE ? 'Quá hẹn' : dayName(DAY) + ', ' + dm(DAY)}</h2><span class="meta">${ALL && !LATE ? due.length + ' đơn' : con.length + ' đơn cần giao'}</span></div><div class="right"><small>Còn thu</small><h3>${money(con.reduce((s, o) => s + Math.max(0, o.conlai), 0))}</h3></div></div>
    ${LATE ? b('Trở về ' + dayName(DAY).toLowerCase() + ' ' + dm(DAY), 'late', 'btn full') : ''}${due.map(o => ticket(o, true)).join('') || (HAS ? empty('Không có đơn', 'Ngày này chưa có đơn hẹn giao.') : '<div class="spinner"></div>')}</div></main>` + nav(1);
}

/* ---------- Chi tiết ---------- */
let BACK = 'don-hang';
function pDetail() {
  const o = findOrder(arg); if (!o) return back('Đơn hàng', 'go:don-hang') + `<main class="pad">${HAS ? empty('Không thấy đơn này', 'Đơn có thể đã bị xóa.') : '<div class="spinner"></div>'}</main>`;
  const i = STS.indexOf(o.st), tre = late(o);
  return back(esc(o.ten || o.ma), 'go:' + BACK, b(ic('edit') + 'Sửa', 'edit', 'txt')) + `<main class="pad"><div class="stack ct"><div class="cot">
    <div class="pair"><div>${badge(o)}<p class="${tre ? 'neg' : 'meta'}">${o.hen ? (tre ? 'Quá hẹn ' : 'Giao ') + (o.hen === today() ? 'hôm nay' : dmy(o.hen)) : 'Chưa hẹn ngày giao'}</p></div>${call(o)}</div>
    <div class="two">${b('Đổi trạng thái', 'status')}${i < 3 && i > -1 ? nextBtn(o) : b('Xem bill', 'go:bill/' + o.ma, 'secondary')}</div>
    <section class="panel"><h2>Cần làm</h2><div class="items">${(o.items || []).map(x => `<div class="it gia"><b class="q">${x.q}</b><div><b class="n">${esc(x.n)}</b>${x.g ? `<p>${links(x.g)}</p>` : ''}<span>${money(x.p)}/món</span></div><strong>${money(x.a)}</strong></div>`).join('') || '<p class="meta">Đơn này không có chi tiết món</p>'}</div>${o.note ? `<div class="noteBox all">${links(o.note)}</div>` : ''}</section>
    <section class="panel stack"><h2>Khách hàng</h2><p>${o.sdt ? esc(o.sdt) : 'Không có số điện thoại'}${o.kenh ? ' · ' + esc(o.kenh) : ''}</p><p>${esc(o.dc) || 'Chưa có địa chỉ'}</p></section></div><div class="cot">
    <section class="panel"><div class="pair"><h2>Thanh toán</h2><b>${esc(o.ttt || 'Chưa thanh toán')}</b></div><div class="mt">${line('Tạm tính', money(o.tam))}${o.km ? line('Ưu đãi' + (o.kmText ? ': ' + esc(o.kmText) : ''), '−' + money(o.km)) : ''}${o.hg ? line('Hạng ' + esc(o.hang), '−' + money(o.hg)) : ''}${o.pd ? line('Trừ điểm', '−' + money(o.pd)) : ''}${tayOf(o) ? line('Giảm thêm', '−' + money(tayOf(o))) : ''}${o.ship ? line('Phí ship', money(o.ship)) : ''}${line('Tổng cộng', money(o.tong), 'tong')}${o.coc ? line('Khách đã trả', money(o.coc)) : ''}${line('Còn thu', money(o.conlai))}</div>
      ${o.conlai > 0 && o.st !== 'Đã hủy' ? b('Ghi nhận khách trả tiền', 'pay', 'secondary full mt') : ''}</section>
    <p class="meta">Mã ${esc(o.ma)} · đặt ${dmy(o.ngay)}${o.gio ? ' lúc ' + o.gio : ''} · ${esc(o.tt)}</p>${b(ic('orders') + 'Xem bill gửi khách', 'go:bill/' + o.ma, 'primary full')}${b(ic('trash') + 'Xóa đơn', 'delete', 'danger')}</div></div></main>`;
}

/* ---------- PIN ---------- */
let pin = '', pinErr = '', pinBusy = false;
const keypad = own => `<main class="pin"><img class="logo" alt="Lãm Xưởng" src="logo.jpg"><h1>${own ? 'Mã PIN chủ shop' : 'Chào Lãm Xưởng!'}</h1><p class="meta">${own ? 'Nhập mã riêng để xem báo cáo.' : 'Nhập mã PIN để mở sổ đơn.'}</p><div class="dots" id="pins" aria-label="Đã nhập ${pin.length} số">${dots()}</div><p id="pinMsg" class="${pinBusy ? 'meta' : 'neg'}" role="alert">${pinBusy ? 'Đang kiểm tra…' : esc(pinErr)}</p>
  <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'x', 0, 'ok'].map(k => b(k === 'x' ? ic('del') : k === 'ok' ? 'Vào' : k, 'pin:' + k, k === 'ok' ? 'ok' : k === 'x' ? 'plain' : '', k === 'x' ? 'aria-label="Xóa số"' : '')).join('')}</div></main>`;
const dots = () => Array.from({ length: Math.max(4, pin.length) }, (_, i) => `<i class="${i < pin.length ? 'filled' : ''}"></i>`).join('');
const pPin = () => keypad(false);
function needPin(msg) { PIN = ''; LS.del('pos_pin'); pin = ''; pinErr = msg || ''; if (route !== 'pin') { closeSheet(); route = 'pin'; V.innerHTML = pPin(); } else if (!pinBusy) V.innerHTML = pPin(); }
async function pinKey(k) {
  if (pinBusy) return;
  if (k === 'x') pin = pin.slice(0, -1); else if (k !== 'ok') pin = (pin + k).slice(0, 12);
  pinErr = ''; $('#pinMsg').textContent = ''; $('#pins').innerHTML = dots();
  if (k !== 'ok' || !pin) return;
  const own = route === 'bao-cao'; pinBusy = true; $('#pinMsg').className = 'meta'; $('#pinMsg').textContent = 'Đang kiểm tra…';
  try {
    if (own) { await openReport(pin); pin = ''; pinBusy = false; render('bao-cao'); return; }
    const d = await api('getInitData', pin); PIN = pin; LS.put('pos_pin', pin); LS.set('pos_cache', { t: Date.now(), d }); applyPos(d); pin = ''; pinBusy = false;
    render(); loadOrders(); LXQ.pump();
  } catch (e) { pinBusy = false; pin = ''; pinErr = e.message; if ($('#pinMsg')) { $('#pinMsg').className = 'neg'; $('#pinMsg').textContent = e.message; $('#pins').innerHTML = dots(); } }
}

/* ---------- Tải dữ liệu: hiện bản lưu trước, tải bản mới ngầm ---------- */
let OLD = '', LO = false, LP = false;
async function loadOrders() {
  if (!PIN || LO) return; LO = true; const seq = SEQ;
  try {
    const d = await api('getOrders'); LO = false; OLD = '';
    if (HAS && (seq !== SEQ || LXQ.count())) { if (LXQ.count()) AGAIN = true; else loadOrders(); return syncBar(); }   // vừa sửa đơn trong lúc tải: danh sách này đã cũ
    const raw = JSON.stringify(d || []), same = HAS && raw === ORD_RAW;
    ORDERS = d || []; ORD_RAW = raw; HAS = true; ORD_AT = Date.now(); LS.put('orders_cache', '{"t":' + ORD_AT + ',"d":' + raw + '}'); syncBar();
    if (!same && !modal && ['don-hang', ...CAL, 'chi-tiet', 'bao-cao'].includes(route)) again('nen');
  } catch (e) {
    LO = false; if (/Sai mã PIN/.test(e.message)) return needPin(e.message);
    OLD = HAS ? 'Chưa tải được đơn mới, đang xem bản lúc ' + new Date(ORD_AT).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : 'Chưa tải được đơn: ' + e.message; syncBar();
  }
}
async function loadPos() {
  if (!PIN || LP || BUSY) return; LP = true;
  try { const d = await api('getInitData', PIN); LP = false; if (BUSY) return; const cu = JSON.stringify([P, PROMOS, LOY.tiers]); applyPos(d); LS.set('pos_cache', { t: Date.now(), d }); if (!modal && ['tao-don', 'gio'].includes(route) && cu !== JSON.stringify([P, PROMOS, LOY.tiers])) again('nen'); }
  catch (e) { LP = false; if (/Sai mã PIN/.test(e.message)) needPin('Mã PIN đã thay đổi, nhập lại'); }
}
const refresh = () => { if (Date.now() - ORD_AT > 60000) loadOrders(); if (Date.now() - POS_AT > 120000) loadPos(); };
let NGAY = today();
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (NGAY !== today()) { if (DAY === NGAY) DAY = today(); NGAY = today(); again('nen'); } refresh(); });
setInterval(() => { if (!document.hidden) refresh(); }, 60000);
