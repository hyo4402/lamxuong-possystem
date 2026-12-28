/* App mới · bill gửi khách. Nội dung, QR và cách tính giống hệt app cũ (index.html). QR sai là tiền không tự vào đơn: sửa thì sửa cả hai */
const BILLS = {}; let BILL = null, QR_READY = Promise.resolve(), PREP = null, BILL_ERR = '';
const BANK_BIN = { vietcombank: '970436', vcb: '970436', bidv: '970418', vietinbank: '970415', viettinbank: '970415', ctg: '970415', agribank: '970405', techcombank: '970407', tcb: '970407', mbbank: '970422', mb: '970422', acb: '970416', vpbank: '970432',
  tpbank: '970423', sacombank: '970403', stb: '970403', vib: '970441', shb: '970443', hdbank: '970437', ocb: '970448', msb: '970426', seabank: '970440', eximbank: '970431', lpbank: '970449', namabank: '970428', bacabank: '970409', abbank: '970425', ncb: '970419', pvcombank: '970412', kienlongbank: '970452' };
const bankBin = s => s.ma_bin && /^\d{6}$/.test(String(s.ma_bin).trim()) ? String(s.ma_bin).trim() : BANK_BIN[fold(s.ngan_hang).replace(/[^a-z]/g, '')] || '';
function crc16(str) {   // CRC-16/CCITT-FALSE
  let crc = 0xFFFF;
  for (let i = 0; i < str.length; i++) { crc ^= str.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF; }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
const tlv = (id, v) => id + String(v.length).padStart(2, '0') + v;
function vietqrPayload(bin, acct, amount, info) {
  const acc = tlv('00', 'A000000727') + tlv('01', tlv('00', bin) + tlv('01', acct)) + tlv('02', 'QRIBFTTA');
  let s = tlv('00', '01') + tlv('01', amount > 0 ? '12' : '11') + tlv('38', acc) + tlv('53', '704');
  if (amount > 0) s += tlv('54', String(Math.round(amount)));
  s += tlv('58', 'VN'); if (info) s += tlv('62', tlv('08', info)); s += '6304';
  return s + crc16(s);
}
const ckInfo = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 25);
function qrPlan(x) {   // còn cọc chưa nhận -> QR cọc; ngược lại QR phần còn lại
  const needDep = (x.canCoc || 0) - (x.coc || 0);
  if (needDep > 0) return { amt: needDep, dep: true, info: ckInfo('SEVQR Coc ' + x.ma) };
  if (!/khoản/i.test(x.tt || 'Chuyển khoản')) return { amt: 0 };
  return { amt: x.conlai, dep: false, info: ckInfo('SEVQR ' + x.ma) };   // SEVQR: từ khoá bắt buộc để SePay nhận giao dịch VietinBank
}
const loadJs = (src, msg) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(msg)); }; document.head.appendChild(s); });
let QRLIB = null, LIBS = null;
const loadQr = () => QRLIB || (QRLIB = loadJs('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', 'Không tải được mã QR, kiểm tra mạng').catch(e => { QRLIB = null; throw e; }));
const loadLibs = () => LIBS || (LIBS = Promise.all(['https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'].map(u => loadJs(u, 'Không tải được phần tạo ảnh, kiểm tra mạng'))).catch(e => { LIBS = null; throw e; }));

function bankBlock(x, s) {
  const q = qrPlan(x); if (!s.so_tai_khoan || !(q.amt > 0)) return '';
  const bin = bankBin(s), pay = bin ? vietqrPayload(bin, String(s.so_tai_khoan).replace(/\s/g, ''), q.amt, q.info) : '';
  return `<div class="bank">${q.dep ? '<b class="req">Mã chuyển cọc</b>' : '<b>Quét mã để chuyển khoản</b>'}${pay ? `<div class="qr"><img id="billQr" data-payload="${esc(pay)}" alt="Mã QR chuyển khoản"></div>` : ''}
    <span>${esc(s.ngan_hang)}${s.chu_tai_khoan ? ', ' + esc(s.chu_tai_khoan) : ''}</span><b class="stk">${esc(s.so_tai_khoan)}</b><span>${q.dep ? 'Số tiền cọc' : 'Số tiền'}: <b>${money(q.amt)}</b></span><span>Nội dung: <b>${esc(q.info || x.ma)}</b></span></div>`;
}
function billHTML(x) {
  const s = x.shop || {}, img = s.hien_anh && x.items.some(i => i.img), cod = /cod/i.test(x.tt || ''), choCoc = (x.canCoc || 0) > (x.coc || 0);
  const r = (l, v, c = '') => `<div class="bl ${c}"><span>${l}</span><b>${v}</b></div>`;
  return `<div class="bh">${x.logo ? `<img src="${x.logo}" alt="">` : ''}<h2>${esc(s.ten_shop)}</h2><p>${[s.dia_chi, s.sdt, s.facebook, s.instagram].filter(Boolean).map(esc).join('<br>')}</p></div>
    <div class="bt"><b>Xác nhận đơn hàng</b><span>${esc(x.ma)} · ${esc(x.ngay)}</span></div>
    <div class="bs">${[['Khách', x.ten], ['SĐT', x.sdt], ['Giao đến', x.dc], ['Hẹn giao', x.hen], ['Thanh toán', x.tt]].filter(m => m[1]).map(m => `<div class="bm"><span>${m[0]}</span><b>${esc(m[1])}</b></div>`).join('')}</div>
    <div class="bs">${x.items.map(i => `<div class="bi">${img ? (i.img ? `<img src="${i.img}" alt="">` : '<i></i>') : ''}<div><b>${esc(i.name)}</b>${i.note ? `<p>${esc(i.note)}</p>` : ''}<p>${i.qty} × ${money(i.price)}</p></div><b>${money(i.amount)}</b></div>`).join('')}</div>
    <div class="bs">${r('Tạm tính', money(x.tamtinh))}${x.km ? r('Ưu đãi' + (x.kmText ? ': ' + esc(x.kmText) : ''), '−' + money(x.km)) : ''}${x.giamHang ? r('Ưu đãi hạng ' + esc(x.hang) + (x.hangPct ? ' (' + x.hangPct + '%)' : ''), '−' + money(x.giamHang)) : ''}${x.giamDiem ? r('Dùng ' + x.diemDung + ' điểm', '−' + money(x.giamDiem)) : ''}${x.giam ? r('Giảm giá', '−' + money(x.giam)) : ''}${x.ship ? r('Phí ship', money(x.ship)) : ''}${r('Tổng cộng', money(x.tong), 'to')}
      ${x.coc ? r('Đã nhận', '−' + money(x.coc)) + r(cod ? 'Thu hộ COD khi nhận hàng' : 'Còn lại', money(x.conlai), 'con') : ''}${choCoc ? r('Vui lòng cọc trước', money(x.canCoc - (x.coc || 0)), 'con') + r(cod ? 'Thu hộ COD khi nhận hàng' : 'Còn lại khi nhận hàng', money(x.tong - x.canCoc)) : ''}${!x.coc && !choCoc && cod && x.conlai > 0 ? r('Thu hộ COD khi nhận hàng', money(x.conlai), 'con') : ''}</div>
    ${x.sdt && (x.diemCong || x.diemDu != null) ? `<p class="bd">${x.hangMoi || x.hang ? 'Hạng ' + esc(x.hangMoi || x.hang) + (x.hangMoi && x.hang && x.hangMoi !== x.hang ? ' (vừa lên hạng!)' : '') + ' · ' : ''}+${x.diemCong || 0} điểm${x.diemDu != null ? ' · còn ' + fmt(x.diemDu) + ' điểm' : ''}</p>` : ''}
    ${x.note ? `<p class="bn">Ghi chú: ${esc(x.note)}</p>` : ''}${bankBlock(x, s)}${s.loi_cam_on ? `<p class="bc">${esc(s.loi_cam_on)}</p>` : ''}`;
}
const pBill = () => {
  BILL = BILLS[arg] || null;
  return back('Bill gửi khách', findOrder(arg) ? 'go:chi-tiet/' + arg : 'nav:don-hang', b('Đơn mới', 'nav:tao-don', 'txt')) + `<main class="billwrap">${BILL ? `<div id="bill">${billHTML(BILL)}</div><p class="center" id="drive">${driveHtml()}</p>` : BILL_ERR ? empty('Chưa mở được bill', esc(BILL_ERR), b('Thử lại', 'go:bill/' + arg)) : '<div class="spinner"></div><p class="center meta">Đang tải bill…</p>'}</main>
    ${BILL ? `<footer class="three">${b(ic('download') + 'Tải ảnh', 'png', 'secondary')}${b('Tải PDF', 'pdf')}${b(ic('share') + 'Gửi khách', 'share', 'primary')}</footer>` : ''}`;
};
const driveHtml = () => BILL.link ? `<a class="lk" href="${esc(BILL.link)}" target="_blank" rel="noopener">Mở bản đã lưu trên Drive</a>` : b('Lưu bản sao lên Drive', 'drive', 'txt');
function afterBill() {
  if (!BILL) {
    if (BILL_ERR) { BILL_ERR = ''; return; }
    const ma = arg; return api('getBill', ma, PIN).then(d => { BILLS[ma] = d; if (route === 'bill' && arg === ma) again(); }, e => { BILL_ERR = e.message; if (route === 'bill' && arg === ma) again(); });
  }
  const el = $('#billQr'), x = BILL; PREP = null;
  QR_READY = !el ? Promise.resolve() : loadQr().then(() => { const q = qrcode(0, 'M'); q.addData(el.dataset.payload); q.make(); el.src = q.createDataURL(6, 24); }).catch(e => { el.closest('.qr').remove(); toast(e.message, '', '', true); });
  setTimeout(() => { if (BILL === x && route === 'bill') prepImage().catch(() => {}); }, 400);   // dựng sẵn ảnh: iPhone chặn chia sẻ nếu chờ lâu sau khi bấm
}
async function makeFile(type) {
  await loadLibs(); await QR_READY;
  const box = document.createElement('div'); box.className = 'offbill'; box.innerHTML = $('#bill').outerHTML; document.body.appendChild(box);   // dựng ngoài màn hình, khổ cố định: máy nào ra ảnh cũng như nhau
  try {
    await Promise.all([...box.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => {}) : 0));
    const cv = await html2canvas(box.firstElementChild, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
    if (type === 'png') return cv.toDataURL('image/png');
    const w = 100, h = w * cv.height / cv.width, pdf = new window.jspdf.jsPDF({ unit: 'mm', format: [w, h], orientation: h >= w ? 'portrait' : 'landscape' });
    pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, w, h); return pdf.output('datauristring');
  } finally { box.remove(); }
}
const toFile = async (url, name) => { const bl = await (await fetch(url)).blob(); return new File([bl], name, { type: bl.type }); };
const prepImage = () => { const ma = BILL.ma; if (!PREP || PREP.ma !== ma) { PREP = { ma, p: makeFile('png').then(async url => ({ url, file: await toFile(url, ma + '.png') })) }; PREP.p.catch(() => { PREP = null; }); } return PREP.p; };
const IS_IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
const IN_APP = /Zalo|FBAN|FBAV|FB_IAB|FBIOS|Instagram|Line\/|TikTok|musical_ly/i.test(navigator.userAgent);
async function shareFile(file) {
  if (!navigator.canShare || !navigator.canShare({ files: [file] })) return false;
  try { await navigator.share({ files: [file], title: file.name }); return true; } catch (e) { return e.name === 'AbortError'; }
}
async function exportBill(kind, el) {   // kind = png | pdf | share
  const chu = el.innerHTML; el.disabled = true; el.textContent = 'Đang tạo…';
  try {
    const { url, file } = kind === 'pdf' ? await makeFile('pdf').then(async u => ({ url: u, file: await toFile(u, BILL.ma + '.pdf') })) : await prepImage();
    if ((kind === 'share' || (IS_IOS && !IN_APP)) && await shareFile(file)) return;
    if (kind !== 'pdf' && (IS_IOS || IN_APP)) return sheet('Nhấn giữ ảnh để lưu', `<img class="full" alt="Bill ${esc(BILL.ma)}" src="${url}">`);
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    toast(kind === 'share' ? 'Máy này không gửi thẳng được, đã tải ảnh về máy' : 'Đã tải về máy');
  } catch (e) { toast('Chưa tạo được file: ' + e.message, '', '', true); } finally { el.disabled = false; el.innerHTML = chu; }
}
async function saveDrive() {
  const x = BILL, p = $('#drive'); p.textContent = 'Đang lưu lên Drive…';
  try { const { url } = await prepImage(); await api('saveBillFile', x.ma, url, 'png', PIN); x.link = await api('saveBillFile', x.ma, await makeFile('pdf'), 'pdf', PIN); toast('Đã lưu ảnh và PDF lên Drive'); }
  catch (e) { toast('Chưa lưu được: ' + e.message, '', '', true); }
  if (BILL === x && $('#drive')) $('#drive').innerHTML = driveHtml();
}
