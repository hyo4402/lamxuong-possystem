/* Biến trang web thành app trên màn hình chính iPhone / Android: thanh tab dưới đáy + mở nhanh, mở được khi mạng yếu. */
(function () {
  const standalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  window.LX_APP = standalone;
  if (standalone) {
    document.documentElement.classList.add('lx');
    const page = location.pathname.split('/').pop() || 'index.html';
    const TABS = [
      ['./', 'index.html', 'Tạo đơn', '<path d="M6 2.5h12v19l-3-2-3 2-3-2-3 2z"/><path d="M9.5 8h5M9.5 12h5"/>'],
      ['lich.html', 'lich.html', 'Lịch giao', '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 2.8V7M16 2.8V7"/>'],
      ['don.html', 'don.html', 'Đơn hàng', '<path d="M9 6h11.5M9 12h11.5M9 18h11.5M3.5 6H5M3.5 12H5M3.5 18H5"/>'],
      ['baocao.html', 'baocao.html', 'Báo cáo', '<path d="M4 20.5h16M7 17v-5M12 17V6M17 17v-8"/>']
    ];
    const nav = document.createElement('nav');
    nav.className = 'lx-tabs'; nav.setAttribute('aria-label', 'Chuyển trang');
    nav.innerHTML = TABS.map(function (t) {
      const on = t[1] === page;
      return '<a href="' + t[0] + '"' + (on ? ' class="on" aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + t[3] + '</svg>' + t[2] + '</a>';
    }).join('');
    nav.addEventListener('click', function (e) { const a = e.target.closest('a'); if (a && a.classList.contains('on')) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    document.body.appendChild(nav);
  }
  /* Hàng chờ sửa đơn: màn hình đổi ngay, thay đổi được ghi lên máy rồi gửi ngầm từng cái một.
     Chuyển tab, tắt app hay mất mạng thì lần mở sau gửi tiếp (updateOrder gửi lại nhiều lần vẫn ra cùng kết quả).
     Trang nghe sự kiện 'lx-sync': detail.k = ok | err | wait | pin */
  window.LXQ = (function () {
    const KEY = 'sync_q', read = function () { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
    const write = function (q) { try { localStorage.setItem(KEY, JSON.stringify(q)); } catch (e) {} };
    const tell = function (d) { window.dispatchEvent(new CustomEvent('lx-sync', { detail: d })); };
    let busy = '', timer = 0, tries = 0;
    function pump() {
      clearTimeout(timer);
      const op = read()[0]; let pin = '';
      try { pin = localStorage.getItem('pos_pin') || ''; } catch (e) {}
      if (busy || !op) return;
      if (!pin) return tell({ k: 'pin' });
      busy = op.id;
      const again = function (ms, msg) { busy = ''; tries++; tell({ k: 'wait', ma: op.ma, msg: msg }); timer = setTimeout(pump, ms); };
      const finish = function (d) { busy = ''; tries = 0; write(read().filter(function (x) { return x.id !== op.id; })); d.ma = op.ma; tell(d); pump(); };
      const ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 45000);
      fetch(window.API_URL, { method: 'POST', redirect: 'follow', keepalive: true, signal: ctl.signal, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: op.fn || 'updateOrder', args: [op.ma, op.p], pin: pin }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          clearTimeout(t);
          if (j.ok) return finish({ k: 'ok', order: j.data });
          const m = j.error || 'Lỗi không xác định';
          if (/Đang có đơn khác/.test(m)) return again(3000, m);
          if (/Tạm khoá/.test(m)) return again(60000, m);
          if (/Sai mã PIN/.test(m)) { busy = ''; return tell({ k: 'pin' }); }
          finish({ k: 'err', msg: m });
        }, function () { clearTimeout(t); again(Math.min(30000, 3000 * (tries + 1)), 'Mạng yếu'); });
    }
    window.addEventListener('online', pump);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) pump(); });
    window.addEventListener('DOMContentLoaded', function () { setTimeout(pump, 0); });
    return {
      pump: pump, count: function (ma) { return read().filter(function (x) { return !ma || x.ma === ma; }).length; },
      add: function (ma, p) {
        const q = read(), last = q.filter(function (x) { return x.ma === ma; }).pop();
        if (last && last.id !== busy) { const cu = last.p.cocCu; Object.assign(last.p, p); if (cu !== undefined) last.p.cocCu = cu; }   // chưa gửi thì gộp chung
        else q.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), ma: ma, p: p });
        write(q); pump();
      },
      del: function (ma) {   // xoá đơn: bỏ các sửa đổi chưa gửi của đơn đó
        const q = read().filter(function (x) { return x.ma !== ma || x.id === busy; });
        q.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), ma: ma, fn: 'deleteOrder' });
        write(q); pump();
      }
    };
  })();
  // Tải ngầm lịch giao khi đang ở trang Tạo đơn, để bấm sang là có sẵn
  if (standalone && window.__LX_PREFETCH !== false && /(^|\/)(index\.html)?$/.test(location.pathname)) {
    const warm = function () {
      let pin = '', at = 0;
      try { pin = localStorage.getItem('pos_pin') || ''; const c = JSON.parse(localStorage.getItem('sched_cache') || 'null'); at = c && !c.stale ? c.t : 0; } catch (e) {}
      if (!pin || document.hidden || Date.now() - at < 180000) return;
      google.script.run.withSuccessHandler(function (d) { try { localStorage.setItem('sched_cache', JSON.stringify({ t: Date.now(), d: d || [] })); } catch (e) {} })
        .withFailureHandler(function () {}).getSchedule();
    };
    setTimeout(warm, 2500); setInterval(warm, 60000);
  }
  if ('serviceWorker' in navigator && window.top === window) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
