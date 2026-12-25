const POS_ORIGIN = 'https://hyo4402.github.io';
const frame = document.getElementById('pos');
let ready = false, queue = [];
frame.addEventListener('load', () => { ready = true; setTimeout(() => { queue.forEach(send); queue = []; }, 1500); });
function send(m) { frame.contentWindow.postMessage({ type: 'lx-fill', field: m.field, value: m.value }, POS_ORIGIN); }
chrome.runtime.onMessage.addListener(m => {
  if (!m || m.type !== 'lx-fill') return;
  ready ? send(m) : queue.push(m);
});
