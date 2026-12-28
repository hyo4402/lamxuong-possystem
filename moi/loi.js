/* App mới · phần lõi: dữ liệu, tính tiền, hàng chờ gửi. Không vẽ màn hình ở đây.
   Dùng chung API, PIN và dữ liệu lưu trên máy (pos_cache, orders_cache, sync_q) với app cũ. */
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => iso(new Date());
const dt = k => new Date(k + 'T00:00:00');
const shift = (k, n) => { const d = dt(k); d.setDate(d.getDate() + n); return iso(d); };
const wd = k => (dt(k).getDay() + 6) % 7;                                  // 0 = thứ Hai
const WEEK = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
const dm = k => k ? +k.slice(8) + '/' + +k.slice(5, 7) : '';
const dmy = k => k ? dm(k) + '/' + k.slice(0, 4) : 'Chưa hẹn';
const dayName = k => k === today() ? 'Hôm nay' : k === shift(today(), -1) ? 'Hôm qua' : k === shift(today(), 1) ? 'Ngày mai' : WEEK[wd(k)];
const money = n => Math.round(Number(n) || 0).toLocaleString('vi-VN') + 'đ';
const num = v => Number(String(v == null ? '' : v).replace(/\D/g, '')) || 0;
const fmt = n => (Math.round(Number(n) || 0)).toLocaleString('vi-VN');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fold = v => String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const gkey = v => String(v || '').trim().replace(/\s+/g, ' ').toLowerCase();
const clone = o => JSON.parse(JSON.stringify(o));
const LS = {
  get(k, f) { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch (e) { return f; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  str(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
  put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(...ks) { ks.forEach(k => { try { localStorage.removeItem(k); } catch (e) {} }); }
};
function normPhone(v) {
  let s = String(v || '').replace(/\D/g, '');
  if (s.startsWith('84') && s.length === 11) s = '0' + s.slice(2); else if (s.length === 9) s = '0' + s;
  return s;
}

let PIN = LS.str('pos_pin');   // bridge.js đọc biến này để gửi kèm mỗi lệnh
const api = (fn, ...a) => new Promise((ok, no) => google.script.run.withSuccessHandler(ok).withFailureHandler(no)[fn](...a));

/* ---------- Sản phẩm ---------- */
const STS = ['Chờ xác nhận', 'Đang may', 'Sẵn sàng giao', 'Đã giao', 'Đã hủy'];
let P = [], C = [], SHOP = {}, PROMOS = [], LISTS = { THANH_TOAN: ['Chuyển khoản', 'Tiền mặt', 'COD'], KENH: ['Facebook', 'Zalo', 'Instagram', 'TikTok', 'Tại shop', 'Khác'] };
let LOY = { cfg: { per: 10000, val: 200, cap: 0.5 }, tiers: [], map: {} }, G = [], POS_AT = 0;
const tracked = p => p.track === true || (p.track === undefined && typeof p.stock === 'number');
const isOut = p => tracked(p) && p.stock <= 0;
/* Combo: SKU dòng đơn = "MÃ COMBO [sku món 1 + sku món 2]". Giống comboSku_ / comboName_ trong Code.gs */
const comboSku = v => { const m = String(v || '').match(/^(.+?)\s*\[(.+)\]$/); return m ? { base: m[1], parts: m[2].split('+').map(x => x.trim()) } : null; };
const isCombo = p => !!(p && p.combo && p.combo.length);
const comboVars = (n, all) => all.filter(p => !isCombo(p) && gkey(p.group || p.name) === gkey(n));
function comboLabel(p, all) {   // "Hồng"; nhóm đang bán nhiều size thì "Hồng XS"
  const size = new Set(all.filter(x => p.group && gkey(x.group) === gkey(p.group)).map(x => x.size || ''));
  return [p.color, size.size > 1 ? p.size : ''].filter(Boolean).join(' ') || p.name;
}
const comboText = (vs, all) => vs.map(p => { const l = comboLabel(p, all); return p.group && l !== p.name ? p.group + ' ' + l : p.name; }).join(', ');
const bySku = s => P.find(p => p.sku === s);
const vLabel = p => [p.color, p.size].filter(Boolean).join(', ');

function applyPos(d, at) {
  P = d.products; C = d.customers; SHOP = d.shop; PROMOS = d.promos || []; if (d.loyalty) LOY = d.loyalty; if (d.lists) LISTS = d.lists;
  POS_AT = at || Date.now();
  buildGroups();
}
function buildGroups() {   // các SKU cùng "Nhóm SP" gộp 1 ô; combo đứng riêng
  const map = new Map(); G = [];
  P.forEach(p => {
    const k = p.group && !isCombo(p) ? 'g:' + gkey(p.group) : 's:' + p.sku;
    let g = map.get(k); if (!g) { g = { key: k, cat: p.cat, v: [] }; map.set(k, g); G.push(g); }
    g.v.push(p);
  });
  G.forEach(g => {
    g.multi = g.v.length > 1; g.combo = isCombo(g.v[0]) ? g.v[0].combo.map(n => ({ n, v: comboVars(n, P) })) : null;
    g.name = g.multi ? g.v[0].group : g.v[0].name;
    const gia = g.v.map(p => p.price); g.lo = Math.min(...gia); g.hi = Math.max(...gia);
    g.out = g.combo ? g.combo.some(m => m.v.every(isOut)) : g.v.every(isOut);
    g.stock = g.combo ? null : g.v.every(tracked) ? g.v.reduce((s, p) => s + Math.max(0, p.stock), 0) : null;
    const anh = g.v.concat(g.combo ? g.combo[0].v : []).filter(p => p.img);
    g.img = (anh.find(p => !isOut(p)) || anh[0] || {}).img || null;
    g.dims = [['color', 'Màu / mẫu'], ['size', 'Size / quy cách']].map(([f, label]) => ({ f, label, opts: [...new Set(g.v.map(p => p[f] || ''))] })).filter(d => d.opts.length > 1 || d.opts[0]);
    if (g.multi && !g.dims.length) g.dims = [{ f: 'sku', label: 'Phân loại', opts: g.v.map(p => p.sku) }];
    g.hay = fold([g.name, g.cat, ...g.v.map(p => [p.name, p.sku, p.color, p.size].join(' '))].join(' '));
  });
}
/* Ảnh chỉ coi là "của màu này" khi không màu nào khác dùng chung */
const ownImg = v => v && v.img && !P.some(p => p !== v && p.img && p.img.ref === v.img.ref && (p.color || p.sku) !== (v.color || v.sku)) ? v.img : null;

/* ---------- Tính tiền: giống hệt Code.gs (và index.html, don.html của app cũ). Sửa thì sửa hết ---------- */
function comboCalc(lines, promos) {
  const res = { total: 0, paid: 0, applied: [] }, units = {};
  lines.forEach(l => { if (l.cb) { res.paid += l.price * l.qty; return; } for (let i = 0; i < l.qty; i++) (units[l.g] = units[l.g] || []).push(l.price); });
  Object.keys(units).forEach(g => units[g].sort((a, b) => b - a));
  for (;;) {   // mỗi vòng áp 1 combo: combo nào bớt được nhiều nhất thì áp trước, lấy món giá cao trước
    let best = null;
    promos.forEach(p => {
      const need = {}; let sum = 0;
      if (p.gs) p.gs.forEach(g => { need[g] = (need[g] || 0) + 1; }); else need[p.g] = p.qty;
      const du = Object.keys(need).every(g => (units[g] || []).length >= need[g] && units[g].slice(0, need[g]).every(x => { sum += x; return true; }));
      if (du && sum > p.price && (!best || sum - p.price > best.disc)) best = { p, need, disc: sum - p.price };
    });
    if (!best) return res;
    Object.keys(best.need).forEach(g => units[g].splice(0, best.need[g]));
    const a = res.applied.find(x => x.name === best.p.name);
    if (a) { a.n++; a.disc += best.disc; } else res.applied.push({ name: best.p.name, n: 1, disc: best.disc });
    res.total += best.disc; res.paid += best.p.price;
  }
}
const NO_TIER = { name: '', pct: 0, comboPct: 0, min: 0 };
function loyaltyCalc(base, comboPaid, tier, wantPts, balance, L) {
  const non = Math.max(0, base - comboPaid);
  const tierDisc = Math.round(non * tier.pct / 100 + comboPaid * tier.comboPct / 100);
  const after = base - tierDisc;
  const maxPts = Math.max(0, Math.min(Math.floor(balance), Math.floor(after * L.cap / L.val)));
  const used = Math.min(Math.max(0, Math.floor(Number(wantPts) || 0)), maxPts);
  return { tierDisc, used, ptsDisc: used * L.val, maxPts, after };
}
const tierOf = s => { let t = null; LOY.tiers.forEach(x => { if (s >= x.min) t = x; }); return t || NO_TIER; };
function loyOf(sdt) {
  const p = normPhone(sdt); if (p.length !== 10) return null;
  const o = LOY.map[p] || { s: 0, p: 0 };
  return { s: o.s, p: o.p, tier: tierOf(o.s), next: LOY.tiers.find(x => x.min > o.s) };
}
const calcLines = items => items.map(l => ({ g: gkey((bySku(l.sku) || {}).group), price: l.price, qty: l.qty, cb: !!comboSku(l.sku) }));
/* Đơn mới */
function calcNew(o) {
  const tam = o.items.reduce((s, l) => s + l.price * l.qty, 0), km = comboCalc(calcLines(o.items), PROMOS), me = loyOf(o.sdt);
  const loy = loyaltyCalc(tam - km.total, km.paid, me ? me.tier : NO_TIER, me ? o.diem : 0, me ? me.p : 0, LOY.cfg);
  const goods = loy.after - loy.ptsDisc, giam = Math.min(o.giam, goods), tong = goods - giam + o.ship;
  const amt = !o.mode ? 0 : o.pct ? (o.pct === 100 ? tong : Math.min(tong, Math.round(tong * o.pct / 100 / 1000) * 1000)) : Math.min(o.coc, tong);
  const coc = o.mode === 'paid' ? amt : 0, canCoc = o.mode === 'req' ? amt : 0;
  return { tam, km: km.total, kmText: km.applied.map(a => a.name + ' ×' + a.n).join(', '), me, hang: me ? me.tier.name : '', hangPct: me ? me.tier.pct : 0, hg: loy.tierDisc, diem: loy.used, pd: loy.ptsDisc, maxPts: loy.maxPts,
    giam, ship: o.ship, tong, coc, canCoc, con: tong - coc, earn: me ? Math.floor((goods - giam) / LOY.cfg.per) : 0 };
}
/* Sửa đơn: hạng và điểm giữ theo lúc đặt. Chỉ để xem trước, số cuối cùng do máy chủ tính */
const tayOf = o => Math.max(0, o.giam - o.km - o.hg - o.pd);   // phần giảm tay
const itemsKey = a => JSON.stringify(a.map(i => [i.sku, i.name, i.qty, i.price, i.note]));
function calcEdit(e, goc) {
  const tam = e.items.reduce((s, l) => s + l.price * l.qty, 0);
  if (itemsKey(e.items) === itemsKey(fromLines(goc.items))) {
    const tong = Math.max(goc.tong + e.ship - goc.ship - (e.giam - tayOf(goc)), e.ship);
    return { doi: false, tam, km: goc.km, kmText: goc.kmText, hang: goc.hang, hg: goc.hg, pd: goc.pd, giam: e.giam, ship: e.ship, tong, coc: e.coc, canCoc: 0, con: Math.max(0, tong - e.coc) };
  }
  const c = comboCalc(calcLines(e.items), PROMOS), t = goc.hang && LOY.tiers.find(x => x.name === goc.hang);
  const hg = t ? Math.round(Math.max(0, tam - c.total - c.paid) * t.pct / 100 + c.paid * t.comboPct / 100) : 0, pd = Math.min(goc.pd, tam - c.total - hg);
  const tong = Math.max(0, tam - c.total - hg - pd - e.giam) + e.ship;
  return { doi: true, tam, km: c.total, kmText: c.applied.map(a => a.name + ' ×' + a.n).join(', '), hang: goc.hang, hg, pd, giam: e.giam, ship: e.ship, tong, coc: e.coc, canCoc: 0, con: Math.max(0, tong - e.coc) };
}
/* Món trong đơn đã lưu {s,n,q,p,g} <-> món đang nhập */
function fromLines(items) {
  return (items || []).map(i => {
    const m = comboSku(i.s) && String(i.n).match(/^(.*?)\s*\((.*)\)$/), p = bySku(i.s);
    return { sku: i.s, name: i.n, title: m ? m[1] : p && p.group && vLabel(p) ? p.group : i.n, vlabel: m ? m[2] : p && p.group ? vLabel(p) : '', price: i.p, qty: i.q, note: i.g || '' };
  });
}
const toLines = items => items.map(l => ({ s: l.sku, n: l.name, q: l.qty, p: l.price, a: l.qty * l.price, g: String(l.note || '').trim() }));

/* ---------- Đơn hàng ---------- */
let ORDERS = [], ORD_RAW = '', ORD_AT = 0, HAS = false, SEQ = 0;
const closed = o => o.st === 'Đã giao' || o.st === 'Đã hủy';
const late = o => !!o.hen && o.hen < today() && !closed(o);
const findOrder = ma => ORDERS.find(o => o.ma === ma);
function keepOrders() {
  ORD_RAW = JSON.stringify(ORDERS);
  LS.put('orders_cache', '{"t":' + ORD_AT + ',"d":' + ORD_RAW + '}');
  ['pos_cache', 'sched_cache'].forEach(k => { const c = LS.get(k, null); if (c) { c.stale = true; LS.set(k, c); } });   // app cũ mở lại thì tự tải mới
}

/* ---------- Hàng chờ sửa đơn (cùng khoá sync_q và cách làm với app cũ, xem app.js) ---------- */
const LXQ = (() => {
  const KEY = 'sync_q', read = () => LS.get(KEY, []), write = q => LS.set(KEY, q);
  const tell = d => window.dispatchEvent(new CustomEvent('lx-sync', { detail: d })), id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  let busy = '', timer = 0, tries = 0;
  function pump() {
    clearTimeout(timer);
    const op = read()[0], pin = LS.str('pos_pin');
    if (busy || !op) return;
    if (!pin) return tell({ k: 'pin' });
    busy = op.id;
    const again = (ms, msg) => { busy = ''; tries++; tell({ k: 'wait', ma: op.ma, msg }); timer = setTimeout(pump, ms); };
    const finish = d => { busy = ''; tries = 0; write(read().filter(x => x.id !== op.id)); d.ma = op.ma; tell(d); pump(); };
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000);
    fetch(window.API_URL, { method: 'POST', redirect: 'follow', keepalive: true, signal: ctl.signal, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: op.fn || 'updateOrder', args: [op.ma, op.p], pin }) })
      .then(r => r.json()).then(j => {
        clearTimeout(t);
        if (j.ok) return finish({ k: 'ok', order: j.data });
        const m = j.error || 'Lỗi không xác định';
        if (/Đang có đơn khác/.test(m)) return again(3000, m);
        if (/Tạm khoá/.test(m)) return again(60000, m);
        if (/Sai mã PIN/.test(m)) { busy = ''; return tell({ k: 'pin' }); }
        finish({ k: 'err', msg: m });
      }, () => { clearTimeout(t); again(Math.min(30000, 3000 * (tries + 1)), 'Mạng yếu'); });
  }
  window.addEventListener('online', pump);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pump(); });
  return {
    pump, count: ma => read().filter(x => !ma || x.ma === ma).length,
    add(ma, p) {
      const q = read(), last = q.filter(x => x.ma === ma).pop();
      if (last && last.id !== busy && !last.fn) { const cu = last.p.cocCu; Object.assign(last.p, p); if (cu !== undefined) last.p.cocCu = cu; }   // chưa gửi thì gộp chung
      else q.push({ id: id(), ma, p });
      write(q); pump();
    },
    del(ma) { const q = read().filter(x => x.ma !== ma || x.id === busy); q.push({ id: id(), ma, fn: 'deleteOrder' }); write(q); pump(); }
  };
})();

/* ---------- Nhập nhanh: máy tự tách trước, AI (parseKhach ở Api.gs) đọc lại sau ---------- */
const Q_PHONE = /(?:\+?84|0)(?:[\s.\-()]*\d){9}(?!\d)/;
function readQuick(raw) {
  const src = String(raw || '').normalize('NFC').trim(), m = src.match(Q_PHONE);
  const clean = v => v.replace(/\s+/g, ' ').replace(/^[\s,;:.|\/\-]+|[\s,;:|\/\-]+$/g, '');
  let t = m ? src.slice(0, m.index) + '\n' + src.slice(m.index + m[0].length) : src;
  t = t.replace(/(^|[\s,;.\-])(?:số điện thoại|điện thoại|sđt|sdt|đt|phone)\s*[:\-]?(?=\s|$)/gi, '$1\n').replace(/(^|[\s,;.\-])(?:tên người nhận|người nhận|họ (?:và )?tên|tên(?: khách)?)\s*:/gi, '$1\n');
  const a = t.match(/(^|[\s,;.\-])(?:địa chỉ(?: giao)?(?: hàng)?|đ\/c|đc|dc)\s*[:\-]?\s+/i);
  const isName = v => v && !/\d/.test(v) && v.split(' ').length <= 5;
  let ten = '', dc = '';
  if (a) {
    const rest = t.slice(a.index + a[0].length).split('\n').map(clean).filter(Boolean);
    ten = t.slice(0, a.index).split('\n').map(clean).filter(Boolean).find(isName) || '';
    if (!ten && rest.length > 1 && isName(rest[rest.length - 1])) ten = rest.pop();
    dc = rest.join(', ');
  } else {
    const parts = t.split('\n').map(clean).filter(Boolean);
    let i = parts.findIndex(isName);
    if (i < 0 && parts.length) {
      const k = parts[0].indexOf(','), h = k > 0 ? clean(parts[0].slice(0, k)) : '';
      if (isName(h)) { parts.splice(0, 1, h, clean(parts[0].slice(k + 1))); i = 0; }
    }
    if (i > -1) ten = parts.splice(i, 1)[0];
    dc = parts.join(', ');
  }
  return { sdt: m ? normPhone(m[0]) : '', ten, dc };
}
