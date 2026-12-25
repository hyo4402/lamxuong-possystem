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
