/**
 * QUẢN LÝ ĐƠN HÀNG — Google Sheet + Apps Script
 * Tabs: SanPham | KhachHang | DonHang | ChiTietDon | CauHinh
 * Code đọc cột theo TÊN TIÊU ĐỀ → được đổi thứ tự / chèn thêm cột, KHÔNG đổi tên tiêu đề.
 */

const TAB = { SP: 'SanPham', KH: 'KhachHang', DH: 'DonHang', CT: 'ChiTietDon', CH: 'CauHinh', KM: 'KhuyenMai', HT: 'HangThanhVien' };
const TZ = 'Asia/Ho_Chi_Minh';

const COLS = {
  SP: ['SKU', 'Tên SP', 'Danh mục', 'Giá bán', 'Tồn kho', 'Ngừng bán', 'Ảnh', 'Mô tả'],
  KH: ['Mã KH', 'Tên KH', 'SĐT', 'Địa chỉ', 'Kênh', 'Ngày tạo', 'Số đơn', 'Tổng chi tiêu', 'Đơn gần nhất', 'Ghi chú'],
  DH: ['Mã đơn', 'Ngày tạo', 'Mã KH', 'Tên KH', 'SĐT', 'Địa chỉ giao', 'Sản phẩm', 'Tạm tính', 'Giảm giá',
       'Phí ship', 'Tổng', 'Đã cọc', 'Còn lại', 'Thanh toán', 'Trạng thái', 'Ngày hẹn giao', 'Ghi chú', 'Link bill'],
  CT: ['Mã đơn', 'Ngày', 'SKU', 'Tên SP', 'SL', 'Đơn giá', 'Thành tiền', 'Ghi chú dòng'],
  KM: ['Tên KM', 'Loại', 'Nhóm SP', 'Số lượng', 'Giá combo', 'Bật', 'Ghi chú'],
  HT: ['Hạng', 'Chi tiêu 12 tháng từ', 'Giảm %', 'Giảm tối đa trên hàng combo %', 'Ghi chú']
};
const LOAI_KM = ['Combo (tự áp)'];   // sau này thêm: Giảm % (chọn), Giảm tiền (chọn), Freeship (chọn)
// Cột tuỳ chọn: Thiết lập sẽ tự thêm, nhưng thiếu cũng không báo lỗi.
// Các dòng cùng "Nhóm SP" gộp thành 1 thẻ ngoài lưới, bấm vào chọn Màu / Size.
const COLS_OPT = {
  SP: ['Nhóm SP', 'Màu / Mẫu', 'Size / Quy cách', 'Combo món 1', 'Combo món 2', 'Combo món 3'],
  DH: ['Kênh', 'Giảm KM', 'Khuyến mãi', 'Hạng', 'Giảm hạng', 'Điểm dùng', 'Giảm điểm', 'Điểm cộng', 'Cần cọc', 'Đã hoàn kho'],
  KH: ['Hạng', 'Điểm']
};

const TRANG_THAI = ['Chờ xác nhận', 'Đang may', 'Sẵn sàng giao', 'Đã giao', 'Đã hủy'];
const THANH_TOAN = ['Chuyển khoản', 'Tiền mặt', 'COD'];
const KENH = ['Facebook', 'Zalo', 'Instagram', 'TikTok', 'Tại shop', 'Khác'];

const CONFIG_DEFAULT = [
  ['ten_shop', 'TÊN SHOP', 'Tên in đầu bill'],
  ['sdt', '0900 000 000', 'SĐT shop'],
  ['dia_chi', 'Địa chỉ shop', ''],
  ['facebook', '', 'Link hoặc tên page'],
  ['instagram', '', ''],
  ['logo', '', 'Link file logo trên Drive (để trống nếu không có)'],
  ['ngan_hang', '', 'VD: Vietcombank'],
  ['ma_bin', '', 'Mã BIN 6 số của ngân hàng (chỉ cần nếu mã QR không hiện). VD Vietcombank: 970436'],
  ['so_tai_khoan', '', ''],
  ['chu_tai_khoan', '', 'Viết hoa không dấu'],
  ['loi_cam_on', 'Cảm ơn bạn đã ủng hộ shop! 💛', 'Dòng cuối bill'],
  ['thu_muc_anh', '', 'Link thư mục Drive chứa ảnh SP (tên file = SKU)'],
  ['thu_muc_bill', '', 'Link thư mục Drive lưu bill PNG/PDF'],
  ['tru_ton_kho', true, 'TRUE = tự trừ tồn kho khi lưu đơn'],
  ['hien_anh_tren_bill', true, 'TRUE = bill có ảnh nhỏ từng sản phẩm'],
  ['ma_pin', '', 'Mã PIN cho trang nhân viên (4-6 số). Đổi mã = khoá nhân viên cũ'],
  ['ma_pin_chu', '', 'Mã PIN xem dashboard báo cáo (chỉ chủ shop). Phải KHÁC ma_pin nhân viên'],
  ['diem_moi_tien', 10000, 'Loyalty: chi bao nhiêu đồng được 1 điểm (tính trên tiền hàng sau mọi giảm giá, không gồm ship)'],
  ['gia_tri_diem', 200, 'Loyalty: 1 điểm trừ được bao nhiêu đồng khi khách dùng'],
  ['diem_toi_da_pct', 50, 'Loyalty: dùng điểm tối đa bao nhiêu % giá trị đơn']
];

/* ======================= MỞ SHEET (chạy được cả trong sheet lẫn web app) ======================= */
function ss_() {
  let ss = null;
  try { ss = SpreadsheetApp.getActive(); } catch (e) {}
  if (ss) return ss;
  const id = PropertiesService.getScriptProperties().getProperty('SS_ID');
  if (!id) throw new Error('Chủ shop cần mở sheet và chạy menu Thiết lập một lần.');
  return SpreadsheetApp.openById(id);
}
function rememberSheet_() {
  try { PropertiesService.getScriptProperties().setProperty('SS_ID', SpreadsheetApp.getActive().getId()); } catch (e) {}
}

/* Mã PIN: trang nhân viên chạy bằng quyền chủ shop, nên mọi lệnh gọi từ trang đó phải có PIN.
   Chủ / người có quyền sửa sheet (dùng popup trong sheet) thì không cần PIN. */
function isEditor_(ss) {
  let email = '';
  try { email = Session.getActiveUser().getEmail(); } catch (e) {}
  if (!email) return false;
  email = email.toLowerCase();
  try { if (ss.getOwner() && ss.getOwner().getEmail().toLowerCase() === email) return true; } catch (e) {}
  try { return ss.getEditors().some(function (u) { return u.getEmail().toLowerCase() === email; }); } catch (e) { return false; }
}
function guard_(pin) {
  const ss = ss_();
  const need = String(config_(ss).ma_pin || '').trim();
  if (!need) return;
  if (String(pin || '').trim() === need) return;
  if (isEditor_(ss)) return;
  throw new Error('Sai mã PIN');
}

/* ======================= TRANG NHÂN VIÊN (web app) ======================= */
function doGet(e) {
  if (e && e.parameter && e.parameter.page === 'baocao') return dashPage_();
  const t = HtmlService.createTemplateFromFile('Popup');
  t.boot = safeJson_({ mode: 'pos', web: true });
  let init;
  try {
    const needPin = String(config_(ss_()).ma_pin || '').trim() !== '';
    init = needPin ? { needPin: true } : { data: getInitData_() };
  } catch (e) { init = { error: e.message }; }
  t.init = safeJson_(init);
  return t.evaluate().setTitle('Tạo đơn hàng')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}
function showStaffLink() {
  const ui = SpreadsheetApp.getUi();
  const url = ScriptApp.getService().getUrl();
  if (!url) { ui.alert('Chưa có link', 'Vào Tiện ích > Apps Script > Triển khai > Triển khai mới > loại "Ứng dụng web", chạy với tư cách "Tôi". Xong quay lại bấm menu này.', ui.ButtonSet.OK); return; }
  const pin = String(config_(ss_()).ma_pin || '').trim();
  ui.alert('Link trang tạo đơn cho nhân viên', url + '\n\n' + (pin ? 'Mã PIN hiện tại: ' + pin : 'CHƯA ĐẶT MÃ PIN: điền ô ma_pin ở tab CauHinh để người ngoài có link không vào được.'), ui.ButtonSet.OK);
}

/* ======================= MENU & POPUP ======================= */
function onOpen() {
  rememberSheet_();
  SpreadsheetApp.getUi().createMenu('🧾 Đơn hàng')
    .addItem('➕ Tạo đơn mới', 'openPOS')
    .addItem('📅 Lịch giao hàng', 'openLichGiao')
    .addItem('🧾 Xem lại bill (dòng đang chọn ở DonHang)', 'openBill')
    .addSeparator()
    .addItem('📊 Cập nhật báo cáo', 'buildReport')
    .addItem('⏰ Tự cập nhật báo cáo mỗi sáng', 'installReportTrigger')
    .addItem('📈 Mở dashboard (trang web)', 'showDashLink')
    .addSeparator()
    .addItem('🔗 Link trang nhân viên', 'showStaffLink')
    .addItem('🏅 Tính lại chi tiêu, hạng & điểm khách hàng', 'recalcLoyalty')
    .addItem('🎁 Tính bù điểm cho đơn cũ (chạy 1 lần)', 'backfillLoyalty')
    .addItem('🩹 Vá ngày tạo bị trống', 'vaNgayTao')
    .addItem('🖼 Đồng bộ ảnh sản phẩm', 'syncImages')
    .addItem('⚙️ Thiết lập / sửa định dạng', 'setup')
    .addToUi();
}

function openPOS() { showDialog_({ mode: 'pos' }, 'Tạo đơn hàng'); }

function openBill() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getActiveSheet();
  let id = '';
  if (sh.getName() === TAB.DH) {
    const row = sh.getActiveRange().getRow();
    if (row > 1) {
      const t = table_(ss, 'DH');
      id = String(sh.getRange(row, t.col['Mã đơn'] + 1).getValue()).trim();
    }
  }
  if (!id) {
    const ui = SpreadsheetApp.getUi();
    const r = ui.prompt('Xem lại bill', 'Nhập mã đơn (VD: DH261005-001)', ui.ButtonSet.OK_CANCEL);
    if (r.getSelectedButton() !== ui.Button.OK) return;
    id = r.getResponseText().trim();
  }
  if (id) showDialog_({ mode: 'bill', orderId: id }, 'Bill ' + id);
}

function showDialog_(boot, title) {
  const t = HtmlService.createTemplateFromFile('Popup');
  t.boot = safeJson_(boot);
  // Nhúng sẵn dữ liệu vào trang → bỏ 1 lượt gọi server sau khi popup mở
  let init;
  try { init = { data: boot.mode === 'bill' ? getBill_(boot.orderId) : getInitData_() }; }
  catch (e) { init = { error: e.message }; }
  t.init = safeJson_(init);
  const html = t.evaluate().setWidth(1200).setHeight(760);
  SpreadsheetApp.getUi().showModalDialog(html, title);
}

function safeJson_(o) {
  return JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

/* ======================= SETUP ======================= */
function setup() {
  const ss = SpreadsheetApp.getActive();
  rememberSheet_();
  // Sheet phải cùng giờ VN. So bằng độ lệch giờ, vì Google đổi tên Asia/Ho_Chi_Minh thành Asia/Saigon.
  const off = function (tz) { return Utilities.formatDate(new Date(), tz, 'Z'); };
  if (off(ss.getSpreadsheetTimeZone()) !== off(TZ)) { ss.setSpreadsheetTimeZone(TZ); SpreadsheetApp.flush(); }

  Object.keys(COLS).forEach(function (k) {
    let sh = ss.getSheetByName(TAB[k]);
    if (!sh) sh = ss.insertSheet(TAB[k]);
    const lastCol = sh.getLastColumn();
    const current = lastCol ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); }) : [];
    const missing = COLS[k].concat(COLS_OPT[k] || []).filter(function (h) { return current.indexOf(h) === -1; });
    if (missing.length) sh.getRange(1, current.filter(String).length + 1, 1, missing.length).setValues([missing]);
    const width = sh.getLastColumn();
    sh.getRange(1, 1, 1, width).setFontWeight('bold').setBackground('#0f766e').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    protectHeader_(sh, width);
  });

  // CauHinh
  let ch = ss.getSheetByName(TAB.CH);
  if (!ch) ch = ss.insertSheet(TAB.CH);
  if (ch.getLastRow() === 0) ch.getRange(1, 1, 1, 3).setValues([['Key', 'Giá trị', 'Giải thích']]);
  const keys = ch.getLastRow() > 1 ? ch.getRange(2, 1, ch.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]).trim(); }) : [];
  const add = CONFIG_DEFAULT.filter(function (r) { return keys.indexOf(r[0]) === -1; });
  if (add.length) ch.getRange(ch.getLastRow() + 1, 1, add.length, 3).setValues(add);
  ch.getRange(1, 1, 1, 3).setFontWeight('bold').setBackground('#0f766e').setFontColor('#ffffff');
  ch.setFrozenRows(1);

  // Định dạng & dropdown
  const money = '#,##0';
  const sp = table_(ss, 'SP');
  fmtCol_(sp, 'Giá bán', money); fmtCol_(sp, 'Tồn kho', '#,##0');
  colRange_(sp, 'Ngừng bán', 300).insertCheckboxes();
  // Nhóm SP: dropdown gợi ý từ chính các tên nhóm đã gõ, vẫn cho gõ tên mới
  const grp = colRange_(sp, 'Nhóm SP', 300);
  grp.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(grp, true).setAllowInvalid(true).build());
  COMBO_MON.forEach(function (h) {
    colRange_(sp, h, 300).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(grp, true).setAllowInvalid(true).build());
    sp.sh.getRange(1, sp.col[h] + 1).setNote('Chỉ điền cho sản phẩm combo: chọn Nhóm SP của từng món trong combo. Khi tạo đơn app sẽ hỏi màu từng món, bill ra 1 dòng, kho trừ ở từng món.');
  });
  sp.sh.getRange(1, sp.col['Nhóm SP'] + 1, 1, 1).setNote('Các dòng cùng tên nhóm gộp thành 1 thẻ khi tạo đơn. Để trống = sản phẩm đứng riêng.');

  const kh = table_(ss, 'KH');
  fmtCol_(kh, 'SĐT', '@'); fmtCol_(kh, 'Ngày tạo', 'dd/mm/yyyy'); fmtCol_(kh, 'Đơn gần nhất', 'dd/mm/yyyy');
  fmtCol_(kh, 'Tổng chi tiêu', money);
  listCol_(kh, 'Kênh', KENH);

  const dh = table_(ss, 'DH');
  fmtCol_(dh, 'SĐT', '@'); fmtCol_(dh, 'Ngày tạo', 'dd/mm/yyyy hh:mm'); fmtCol_(dh, 'Ngày hẹn giao', 'dd/mm/yyyy');
  ['Tạm tính', 'Giảm giá', 'Phí ship', 'Tổng', 'Đã cọc', 'Còn lại'].forEach(function (h) { fmtCol_(dh, h, money); });
  listCol_(dh, 'Trạng thái', TRANG_THAI);
  listCol_(dh, 'Kênh', KENH);
  listCol_(dh, 'Thanh toán', THANH_TOAN);
  statusColors_(dh);

  fmtCol_(dh, 'Giảm KM', money);

  fmtCol_(dh, 'Cần cọc', money);
  fmtCol_(dh, 'Giảm hạng', money); fmtCol_(dh, 'Giảm điểm', money);
  const ht = table_(ss, 'HT');
  if (!ht.rows.some(function (r) { return String(r[ht.col['Hạng']]).trim(); })) {
    append_(ht, [
      toRow_(ht, { 'Hạng': 'Thành viên', 'Chi tiêu 12 tháng từ': 0, 'Giảm %': 0, 'Ghi chú': 'Có SĐT là thành viên, chỉ tích điểm' }),
      toRow_(ht, { 'Hạng': 'Bạc', 'Chi tiêu 12 tháng từ': 500000, 'Giảm %': 3, 'Ghi chú': '' }),
      toRow_(ht, { 'Hạng': 'Vàng', 'Chi tiêu 12 tháng từ': 1500000, 'Giảm %': 5, 'Ghi chú': '' }),
      toRow_(ht, { 'Hạng': 'Kim cương', 'Chi tiêu 12 tháng từ': 3000000, 'Giảm %': 8, 'Giảm tối đa trên hàng combo %': 5, 'Ghi chú': 'Hàng đã vào combo chỉ giảm thêm 5%' })
    ]);
  }
  fmtCol_(ht, 'Chi tiêu 12 tháng từ', money);
  ht.sh.getRange(1, ht.col['Chi tiêu 12 tháng từ'] + 1).setNote('Tổng tiền hàng (Tổng - Phí ship) các đơn không hủy trong 365 ngày gần nhất.');
  ht.sh.getRange(1, ht.col['Giảm tối đa trên hàng combo %'] + 1).setNote('Để trống = giảm như cột "Giảm %". Dùng để hàng đã giảm combo không bị giảm quá sâu.');

  const km = table_(ss, 'KM');
  if (!km.rows.some(function (r) { return String(r[km.col['Tên KM']]).trim(); })) {
    append_(km, [
      toRow_(km, { 'Tên KM': 'Combo 2 lót ly', 'Loại': LOAI_KM[0], 'Nhóm SP': 'Lót ly vải', 'Số lượng': 2, 'Giá combo': 89000, 'Bật': true, 'Ghi chú': 'Mix màu tuỳ ý' }),
      toRow_(km, { 'Tên KM': 'Combo 4 lót ly', 'Loại': LOAI_KM[0], 'Nhóm SP': 'Lót ly vải', 'Số lượng': 4, 'Giá combo': 169000, 'Bật': true, 'Ghi chú': 'Mix màu tuỳ ý' })
    ]);
  }
  fmtCol_(km, 'Giá combo', money); fmtCol_(km, 'Số lượng', '0');
  colRange_(km, 'Bật', 50).insertCheckboxes();
  listCol_(km, 'Loại', LOAI_KM);
  km.sh.getRange(1, km.col['Nhóm SP'] + 1).setNote('Gõ đúng tên ở cột "Nhóm SP" bên tab SanPham. Mua đủ "Số lượng" (mix màu/size tuỳ ý) thì tự tính "Giá combo". Combo ghép 2 nhóm khác nhau thì gõ dấu + ở giữa, VD: Túi pouch + Lót ly vải (mỗi nhóm 1 món).');

  const ct = table_(ss, 'CT');
  fmtCol_(ct, 'Ngày', 'dd/mm/yyyy hh:mm'); fmtCol_(ct, 'Đơn giá', money); fmtCol_(ct, 'Thành tiền', money);

  // chạy từ trình soạn Apps Script thì không có giao diện Sheet -> chỉ ghi log
  try { SpreadsheetApp.getUi().alert('✅ Thiết lập xong. Tải lại trang (F5) nếu chưa thấy menu "🧾 Đơn hàng".'); }
  catch (e) { console.log('✅ Thiết lập xong'); }
}

function colRange_(t, header, minRows) {
  const n = Math.max(t.sh.getMaxRows() - 1, minRows || 1);
  if (t.sh.getMaxRows() - 1 < n) t.sh.insertRowsAfter(t.sh.getMaxRows(), n - (t.sh.getMaxRows() - 1));
  return t.sh.getRange(2, t.col[header] + 1, n, 1);
}
function fmtCol_(t, header, fmt) { colRange_(t, header).setNumberFormat(fmt); }
function listCol_(t, header, list) {
  colRange_(t, header).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(list, true).setAllowInvalid(false).build());
}
function protectHeader_(sh, width) {
  sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (p) {
    if (p.getDescription() === 'header') p.remove();
  });
  sh.getRange(1, 1, 1, width).protect().setDescription('header').setWarningOnly(true);
}
function statusColors_(dh) {
  const col = dh.col['Trạng thái'] + 1;
  const range = dh.sh.getRange(2, col, dh.sh.getMaxRows() - 1, 1);
  const colors = { 'Chờ xác nhận': '#fef3c7', 'Đang may': '#dbeafe', 'Sẵn sàng giao': '#e0e7ff', 'Đã giao': '#dcfce7', 'Đã hủy': '#f3f4f6' };
  const rules = dh.sh.getConditionalFormatRules().filter(function (r) {
    return !r.getRanges().some(function (x) { return x.getColumn() === col; });
  });
  Object.keys(colors).forEach(function (s) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(s).setBackground(colors[s]).setRanges([range]).build());
  });
  dh.sh.setConditionalFormatRules(rules);
}

/* ======================= HELPERS ======================= */
const gkey_ = function (v) { return String(v == null ? '' : v).trim().replace(/\s+/g, ' ').toLowerCase(); };

// Đọc tab KhuyenMai -> danh sách combo đang bật
function promos_(ss) {
  if (!ss.getSheetByName(TAB.KM)) return [];
  const t = table_(ss, 'KM'), c = t.col, out = [];
  t.rows.forEach(function (r) {
    const name = String(r[c['Tên KM']]).trim();
    const qty = Math.floor(Number(r[c['Số lượng']]));
    const price = Number(r[c['Giá combo']]);
    if (!name || !isTrue_(r[c['Bật']]) || String(r[c['Loại']]).indexOf('Combo') !== 0) return;
    const g = gkey_(r[c['Nhóm SP']]);
    if (!(price > 0) || !g) return;
    if (g.indexOf('+') > 0) {   // ghép nhóm: "Túi pouch + Lót ly vải" = mỗi nhóm 1 món, không cần cột Số lượng
      const gs = g.split('+').map(gkey_).filter(String);
      if (gs.length > 1) out.push({ name: name, g: g, gs: gs, qty: gs.length, price: price });
      return;
    }
    if (!(qty >= 2)) return;
    out.push({ name: name, g: g, qty: qty, price: price });
  });
  return out;
}

/**
 * Tính combo. lines = [{g, price, qty}], promos = promos_(). Trả {total, paid, applied:[{name,n,disc}]}
 * Combo cùng nhóm: đủ "Số lượng" món của nhóm (mix tuỳ ý). Combo ghép nhóm (gs): mỗi nhóm trong danh sách 1 món.
 * (Popup.html, index.html và don.html có bản giống hệt để hiện tổng tiền trước khi lưu — sửa thì sửa hết.)
 */
function comboCalc_(lines, promos) {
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
const kmText_ = function (km) { return km.applied.map(function (a) { return a.name + ' ×' + a.n; }).join(', '); };

/* ======================= LOYALTY ======================= */
function loyCfg_(cfg) {
  return { per: Number(cfg.diem_moi_tien) > 0 ? Number(cfg.diem_moi_tien) : 10000,
           val: Number(cfg.gia_tri_diem) > 0 ? Number(cfg.gia_tri_diem) : 200,
           cap: Number(cfg.diem_toi_da_pct) >= 0 && String(cfg.diem_toi_da_pct) !== '' ? Number(cfg.diem_toi_da_pct) / 100 : 0.5 };
}
// Bảng hạng, sắp theo mốc tăng dần
function tiers_(ss) {
  if (!ss.getSheetByName(TAB.HT)) return [];
  const t = table_(ss, 'HT'), c = t.col;
  return t.rows.filter(function (r) { return String(r[c['Hạng']]).trim(); }).map(function (r) {
    const pct = Number(r[c['Giảm %']]) || 0, cp = r[c['Giảm tối đa trên hàng combo %']];
    return { name: String(r[c['Hạng']]).trim(), min: Number(r[c['Chi tiêu 12 tháng từ']]) || 0, pct: pct,
             comboPct: (cp === '' || cp == null) ? pct : Math.min(pct, Number(cp) || 0) };
  }).sort(function (a, b) { return a.min - b.min; });
}
/** Gom chi tiêu 12 tháng + số dư điểm theo SĐT, tính thẳng từ DonHang (đơn hủy tự bị loại) */
function loyaltyMap_(dh, now, onlyPhone) {
  const c = dh.col, out = {}, since = now.getTime() - 365 * 86400000;
  const has = function (h) { return c[h] !== undefined; };
  dh.rows.forEach(function (r) {
    const ph = normPhone_(r[c['SĐT']]);
    if (!ph || (onlyPhone && ph !== onlyPhone)) return;
    if (String(r[c['Trạng thái']]).trim() === 'Đã hủy') return;
    const o = out[ph] = out[ph] || { s: 0, p: 0 };
    const d = r[c['Ngày tạo']];
    if (d instanceof Date && d.getTime() >= since) o.s += (Number(r[c['Tổng']]) || 0) - (Number(r[c['Phí ship']]) || 0);
    if (has('Điểm cộng')) o.p += Number(r[c['Điểm cộng']]) || 0;
    if (has('Điểm dùng')) o.p -= Number(r[c['Điểm dùng']]) || 0;
  });
  return out;
}
function tierOf_(tiers, spend) {
  let t = null;
  tiers.forEach(function (x) { if (spend >= x.min) t = x; });
  return t || { name: '', min: 0, pct: 0, comboPct: 0 };
}
/**
 * Áp hạng + điểm. base = tiền hàng sau combo, comboPaid = phần tiền của hàng đã vào combo.
 * (Popup.html có bản giống hệt — sửa thì sửa cả 2.)
 */
function loyaltyCalc_(base, comboPaid, tier, wantPts, balance, L) {
  const non = Math.max(0, base - comboPaid);
  const tierDisc = Math.round(non * tier.pct / 100 + comboPaid * tier.comboPct / 100);
  const after = base - tierDisc;
  const maxPts = Math.max(0, Math.min(Math.floor(balance), Math.floor(after * L.cap / L.val)));
  const used = Math.min(Math.max(0, Math.floor(Number(wantPts) || 0)), maxPts);
  return { tierDisc: tierDisc, used: used, ptsDisc: used * L.val, maxPts: maxPts, after: after };
}
/**
 * Chạy 1 lần cho data cũ: đơn cũ (có SĐT, không hủy) chưa có "Điểm cộng" -> tính bù theo tỉ lệ hiện tại.
 * Chạy lại nhiều lần vẫn an toàn: ô đã có số thì không đụng.
 */
function backfillLoyalty() {
  const ss = ss_(), cfg = config_(ss), L = loyCfg_(cfg);
  const dh = table_(ss, 'DH'), c = dh.col;
  if (c['Điểm cộng'] === undefined || c['Điểm dùng'] === undefined) throw new Error('Chạy menu Thiết lập trước');
  let n = 0, pts = 0;
  const colCong = dh.rows.map(function (r) {
    let v = r[c['Điểm cộng']];
    const ph = normPhone_(r[c['SĐT']]);
    const huy = String(r[c['Trạng thái']]).trim() === 'Đã hủy';
    if ((v === '' || v == null) && ph && !huy && String(r[c['Mã đơn']]).trim()) {
      const goods = (Number(r[c['Tổng']]) || 0) - (Number(r[c['Phí ship']]) || 0);
      v = Math.max(0, Math.floor(goods / L.per)); n++; pts += v;
    }
    return [v];
  });
  const colDung = dh.rows.map(function (r) { const v = r[c['Điểm dùng']]; return [(v === '' || v == null) && normPhone_(r[c['SĐT']]) ? 0 : v]; });
  if (dh.rows.length) {
    dh.sh.getRange(2, c['Điểm cộng'] + 1, colCong.length, 1).setValues(colCong);
    dh.sh.getRange(2, c['Điểm dùng'] + 1, colDung.length, 1).setValues(colDung);
  }
  SpreadsheetApp.flush();
  recalcLoyalty();
  const msg = 'Đã tính bù ' + pts + ' điểm cho ' + n + ' đơn cũ, cập nhật hạng & điểm khách hàng.';
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { console.log(msg); }
}

function recalcLoyalty() {
  const ss = ss_(), now = new Date();
  const kh = table_(ss, 'KH'), c = kh.col;
  if (c['Hạng'] === undefined || c['Điểm'] === undefined) throw new Error('Chạy menu Thiết lập trước');
  const dh = table_(ss, 'DH'), dc = dh.col;
  const map = loyaltyMap_(dh, now), tiers = tiers_(ss);
  if (!kh.rows.length) return;
  // Tính lại Số đơn / Tổng chi tiêu (không gồm ship, bỏ đơn hủy) / Đơn gần nhất từ DonHang
  const agg = {};
  dh.rows.forEach(function (r) {
    const ph = normPhone_(r[dc['SĐT']]);
    if (!ph || !String(r[dc['Mã đơn']]).trim() || String(r[dc['Trạng thái']]).trim() === 'Đã hủy') return;
    const a = agg[ph] = agg[ph] || { n: 0, s: 0, last: null, first: null, kenh: '' };
    a.n++; a.s += (Number(r[dc['Tổng']]) || 0) - (Number(r[dc['Phí ship']]) || 0);
    const d = r[dc['Ngày tạo']];
    if (d instanceof Date && (!a.last || d > a.last)) a.last = d;
    const k = dc['Kênh'] === undefined ? '' : String(r[dc['Kênh']] || '').trim();
    if (k && d instanceof Date && (!a.first || d < a.first)) { a.first = d; a.kenh = k; }   // kênh của đơn đầu tiên
  });
  // Kênh khách = first channel: chỉ điền nếu đang trống, không ghi đè
  kh.sh.getRange(2, c['Kênh'] + 1, kh.rows.length, 1).setValues(kh.rows.map(function (r) {
    const cur = String(r[c['Kênh']] || '').trim(), a = agg[normPhone_(r[c['SĐT']])];
    return [cur || (a && a.kenh) || ''];
  }));
  ['Số đơn', 'Tổng chi tiêu', 'Đơn gần nhất'].forEach(function (h) {
    kh.sh.getRange(2, c[h] + 1, kh.rows.length, 1).setValues(cells_(kh.rows.map(function (r) {
      const a = agg[normPhone_(r[c['SĐT']])];
      if (!a) return [h === 'Đơn gần nhất' ? r[c[h]] : 0];
      return [h === 'Số đơn' ? a.n : h === 'Tổng chi tiêu' ? a.s : (a.last || r[c[h]])];
    })));
  });
  const vals = kh.rows.map(function (r) {
    const o = map[normPhone_(r[c['SĐT']])] || { s: 0, p: 0 };
    return [tierOf_(tiers, o.s).name, o.p];
  });
  kh.sh.getRange(2, c['Hạng'] + 1, vals.length, 1).setValues(vals.map(function (v) { return [v[0]]; }));
  kh.sh.getRange(2, c['Điểm'] + 1, vals.length, 1).setValues(vals.map(function (v) { return [v[1]]; }));
  try { ss.toast('Đã tính lại số đơn, chi tiêu (không gồm ship), hạng & điểm cho ' + vals.length + ' khách', 'Khách hàng', 5); } catch (e) {}
}

// Tên SP; nếu ô trống thì ghép từ Nhóm SP - Màu - Size
function spName_(t, r) {
  const g = function (h) { return t.col[h] === undefined ? '' : String(r[t.col[h]] == null ? '' : r[t.col[h]]).trim(); };
  return g('Tên SP') || [g('Nhóm SP'), g('Màu / Mẫu'), g('Size / Quy cách')].filter(String).join(' - ') || g('SKU');
}
/* ---------- SẢN PHẨM COMBO ----------
 * Sản phẩm có điền "Combo món 1..3" (= Nhóm SP của từng món) là combo: chọn màu từng món, đơn và bill chỉ 1 dòng.
 * Món đã chọn nằm trong cột SKU của ChiTietDon: "COMBO - TUIVI [TUI01-XS-HONG + VI01-NS]". Kho trừ / hoàn ở từng món, không đụng tồn của dòng combo.
 */
const COMBO_MON = ['Combo món 1', 'Combo món 2', 'Combo món 3'];
function comboSku_(sku) { const m = String(sku || '').trim().match(/^(.+?)\s*\[(.+)\]$/); return m ? { base: m[1], parts: m[2].split('+').map(function (x) { return x.trim(); }) } : null; }
function comboNeed_(sp, r) { return COMBO_MON.map(function (h) { return sp.col[h] === undefined || r[sp.col[h]] == null ? '' : String(r[sp.col[h]]).trim().replace(/\s+/g, ' '); }).filter(String); }
const comboGrp_ = function (sp, r) { const g = sp.col['Nhóm SP']; return (g === undefined ? '' : gkey_(r[g])) || gkey_(spName_(sp, r)); };
// Các dòng SanPham của từng món đã chọn. Không phải combo -> []
function comboParts_(sp, idx, r, cb) {
  const need = comboNeed_(sp, r), ten = spName_(sp, r);
  if (!need.length) { if (cb) throw new Error(ten + ' chưa khai báo món trong combo ở tab SanPham'); return []; }
  if (!cb || cb.parts.length !== need.length) throw new Error(ten + ': cần chọn màu từng món. Nếu không thấy chỗ chọn, đóng app rồi mở lại');
  return cb.parts.map(function (k, i) {
    const x = sp.rows[idx[k]];
    if (!x) throw new Error('Không tìm thấy SKU ' + k);
    if (comboGrp_(sp, x) !== gkey_(need[i])) throw new Error(ten + ': ' + spName_(sp, x) + ' không phải ' + need[i]);
    return x;
  });
}
// "Combo Túi + Ví (Túi pouch Hồng, Ví vải mini Nâu sao)". Size chỉ ghi khi nhóm đó đang bán nhiều size. Giống comboName ở giao diện
function comboName_(sp, r, mon) {
  const c = sp.col, v = function (x, h) { return c[h] === undefined || x[c[h]] == null ? '' : String(x[c[h]]).trim().replace(/\s+/g, ' '); };
  if (!mon.length) return spName_(sp, r);
  return spName_(sp, r) + ' (' + mon.map(function (x) {
    const g = gkey_(v(x, 'Nhóm SP')), size = {};
    if (g) sp.rows.forEach(function (y) { if (gkey_(v(y, 'Nhóm SP')) === g && !isTrue_(y[c['Ngừng bán']])) size[v(y, 'Size / Quy cách')] = 1; });
    const l = [v(x, 'Màu / Mẫu'), Object.keys(size).length > 1 ? v(x, 'Size / Quy cách') : ''].filter(String).join(' ');
    return g && l ? v(x, 'Nhóm SP') + ' ' + l : spName_(sp, x);
  }).join(', ') + ')';
}
// Cộng số lượng theo SKU thật trong kho: dòng combo tính vào từng món
function addQty_(map, sku, n) { const cb = comboSku_(sku); (cb ? cb.parts : [sku]).forEach(function (k) { map[k] = (map[k] || 0) + n; }); }

/**
 * Đọc nhiều tab bằng 1 lượt gọi (dịch vụ nâng cao "Google Sheets API"), table_ / config_ lấy ra dùng 1 lần.
 * Chỉ gọi TRƯỚC khi ghi. Dịch vụ lỗi hoặc chưa bật thì bỏ qua, table_ tự đọc từng tab như cũ.
 */
let PRE_ = {};
const COT_NGAY = { 'Ngày': 1, 'Ngày tạo': 1, 'Ngày hẹn giao': 1, 'Đơn gần nhất': 1 };
function preload_(ss, keys) {
  try {
    const r = Sheets.Spreadsheets.Values.batchGet(ss.getId(), { ranges: keys.map(function (k) { return TAB[k]; }), valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER' });
    keys.forEach(function (k, i) { PRE_[TAB[k]] = rows_(r.valueRanges[i].values || [[]]); });
  } catch (e) { PRE_ = {}; console.warn('Đọc gộp không được, đọc từng tab: ' + e.message); }
}
// Đưa về đúng dạng getValues(): ô trống cuối hàng là '', số ở cột ngày là Date
function rows_(v) {
  const w = v.reduce(function (m, r) { return Math.max(m, r.length); }, 1);
  const ngay = (v[0] || []).map(function (h) { return !!COT_NGAY[String(h).trim()]; });
  return v.map(function (r, i) {
    const o = [];
    for (let j = 0; j < w; j++) {
      const x = r[j] === undefined || r[j] === null ? '' : r[j];
      o.push(i && ngay[j] && typeof x === 'number' ? new Date(Math.round((x - 25569) * 86400000 - 7 * 3600000)) : x);
    }
    return o;
  });
}
function values_(sh, name) {
  const v = PRE_[name];
  if (v) { delete PRE_[name]; return v; }
  return sh.getDataRange().getValues();   // 1 lượt gọi: mỗi lượt gọi Sheet mất 0,1-0,3 giây
}

function table_(ss, key) {
  const sh = ss.getSheetByName(TAB[key]);
  if (!sh) throw new Error('Thiếu tab "' + TAB[key] + '". Chạy menu 🧾 Đơn hàng > Thiết lập.');
  const values = values_(sh, TAB[key]);
  const headers = values[0].map(function (h) { return String(h).trim(); });
  const col = {};
  headers.forEach(function (h, i) { if (h && col[h] === undefined) col[h] = i; });
  COLS[key].forEach(function (h) {
    if (col[h] === undefined) throw new Error('Tab "' + TAB[key] + '" thiếu cột "' + h + '". Chạy menu Thiết lập.');
  });
  return { sh: sh, headers: headers, col: col, rows: values.slice(1) };
}

function toRow_(t, obj) {
  const r = t.headers.map(function () { return ''; });
  Object.keys(obj).forEach(function (k) { if (t.col[k] !== undefined) r[t.col[k]] = obj[k]; });
  return r;
}

/**
 * Đổi Date thành số ngày của Google Sheet (giờ VN, +7 cố định) trước khi ghi.
 * Vì sao: khi tab đang bật bộ lọc, dòng mới bị ẩn và ô ghi bằng Date bị TRỐNG, trong khi ô ghi bằng số vẫn lưu được
 * (đơn 21-25/12/2026). Ô có sẵn định dạng ngày nên vẫn hiện là ngày. Mọi chỗ ghi ngày vào Sheet phải đi qua hàm này.
 */
function cell_(v) { return v instanceof Date ? (v.getTime() + 7 * 3600000) / 86400000 + 25569 : v; }
function cells_(rows) { return rows.map(function (r) { return r.map(cell_); }); }

function append_(t, rows) {
  if (!rows.length) return 0;
  // Không hỏi lại Sheet dòng cuối ở đâu: đọc sau khi ghi buộc Google tính lại cả Sheet, mỗi lần mất gần nửa giây
  const start = t.rows.length + 2;
  let range;
  try { range = t.sh.getRange(start, 1, rows.length, rows[0].length); }
  catch (e) {   // hết dòng trống
    t.sh.insertRowsAfter(t.sh.getMaxRows(), rows.length + 50);
    range = t.sh.getRange(start, 1, rows.length, rows[0].length);
  }
  range.setValues(cells_(rows));
  t.rows = t.rows.concat(rows);
  return start;   // dòng đầu tiên vừa ghi
}

/** Đọc lại dòng vừa ghi: ô ngày nào bị trống thì ghi lại, ô hiện thành số thì đặt lại định dạng ngày. dates = { 'Tên cột': Date hoặc '' } */
function ensureDates_(t, row, dates) {
  const got = t.sh.getRange(row, 1, 1, t.headers.length).getValues()[0];
  let fixed = false;
  Object.keys(dates).forEach(function (h) {
    if (!dates[h] || t.col[h] === undefined) return;
    const v = got[t.col[h]], empty = String(v).trim() === '';
    if (!empty && typeof v !== 'number') return;
    const c = t.sh.getRange(row, t.col[h] + 1);
    if (empty) c.setValue(cell_(dates[h]));
    c.setNumberFormat(h === 'Ngày tạo' ? 'dd/mm/yyyy hh:mm' : 'dd/mm/yyyy');
    console.warn('Ô "' + h + '" dòng ' + row + (empty ? ' bị trống sau khi lưu, đã ghi lại' : ' chưa có định dạng ngày, đã đặt lại'));
    fixed = true;
  });
  if (fixed) SpreadsheetApp.flush();
}

/**
 * Menu "Vá ngày tạo bị trống": lấy lại ngày từ ChiTietDon. Chỉ ghi vào ô đang trống, chạy lại nhiều lần vẫn an toàn.
 * Mã đơn từng bị dùng lại (xoá đơn rồi tạo mới) thì lấy lần tạo SAU CÙNG.
 */
function vaNgayTao() {
  const ss = ss_(), dh = table_(ss, 'DH'), c = dh.col, ct = table_(ss, 'CT'), k = ct.col;
  const last = {};
  ct.rows.forEach(function (r) {
    const id = String(r[k['Mã đơn']]).trim(), d = r[k['Ngày']];
    if (id && d instanceof Date && (!last[id] || d > last[id])) last[id] = d;
  });
  const ok = [], fail = [], noHen = [];
  dh.rows.forEach(function (r, i) {
    const id = String(r[c['Mã đơn']]).trim();
    if (!id) return;
    if (String(r[c['Ngày hẹn giao']]).trim() === '') noHen.push(id);
    if (String(r[c['Ngày tạo']]).trim() !== '') return;
    if (!last[id]) { fail.push(id); return; }
    dh.sh.getRange(i + 2, c['Ngày tạo'] + 1).setValue(cell_(last[id]));
    ok.push(id);
  });
  SpreadsheetApp.flush();
  const msg = 'Đã điền lại Ngày tạo cho ' + ok.length + ' đơn' + (ok.length ? ': ' + ok.join(', ') : '') + '.' +
    (fail.length ? '\nKhông tìm được ngày: ' + fail.join(', ') : '') +
    (noHen.length ? '\nĐơn chưa có Ngày hẹn giao (cần tự điền): ' + noHen.join(', ') : '');
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { console.log(msg); }
}

let CFG_MEMO_ = null;   // mỗi lệnh gọi chỉ đọc CauHinh 1 lần (trước đây đọc 3-4 lần)
function config_(ss) {
  if (CFG_MEMO_) return CFG_MEMO_;
  const sh = ss.getSheetByName(TAB.CH);
  const c = {};
  if (!sh) return c;
  if (!PRE_[TAB.CH]) preload_(ss, ['CH']);
  values_(sh, TAB.CH).slice(1).forEach(function (r) {
    const k = String(r[0]).trim();
    if (k) c[k] = r[1];
  });
  CFG_MEMO_ = c;
  return c;
}

function isTrue_(v) {
  if (v === true) return true;
  const s = String(v).trim().toUpperCase();
  return s === 'TRUE' || s === '1' || s === 'X' || s === 'YES' || s === 'CÓ';
}

function normPhone_(v) {
  let s = String(v == null ? '' : v).replace(/\D/g, '');
  if (!s) return '';
  if (s.indexOf('84') === 0 && s.length === 11) s = '0' + s.slice(2);
  else if (s.length === 9) s = '0' + s;
  return s;
}

function fmtDate_(d, withTime) {
  if (!d) return '';
  const x = d instanceof Date ? d : new Date(d);
  if (isNaN(x.getTime())) return String(d);
  return Utilities.formatDate(x, TZ, withTime ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy');
}

function driveId_(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  let m = s.match(/\/d\/([-\w]{20,})/) || s.match(/[?&]id=([-\w]{20,})/) || s.match(/\/folders\/([-\w]{20,})/);
  if (m) return m[1];
  if (/^[-\w]{20,}$/.test(s)) return s;
  return '';
}

function imgRef_(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  return driveId_(s) || (/^https?:\/\//.test(s) ? s : '');
}

function imgInfo_(v) {
  const ref = imgRef_(v);
  if (!ref) return null;
  if (/^https?:/.test(ref)) return { ref: ref, src: ref, alt: '' };
  return {
    ref: ref,
    src: 'https://drive.google.com/thumbnail?id=' + ref + '&sz=w300',
    alt: 'https://lh3.googleusercontent.com/d/' + ref + '=w300'
  };
}

const imgKey_ = function (ref) { return 'img2_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, ref)); };
let IMG_MEMO_ = {};
/** Tải sẵn nhiều ảnh cùng lúc (logo + món trên bill). Ảnh nào hỏng thì getImageData tự thử lại từng cách. */
function warmImages_(refs) {
  const cache = CacheService.getScriptCache(), keys = {};
  refs.forEach(function (r) { if (r) keys[imgKey_(r)] = r; });
  const all = Object.keys(keys), hit = all.length ? cache.getAll(all) : {};
  Object.keys(hit).forEach(function (k) { IMG_MEMO_[k] = hit[k]; });
  const need = all.filter(function (k) { return !hit[k] && !/^https?:/.test(keys[k]); });
  if (need.length < 2) return;
  try {
    const auth = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
    UrlFetchApp.fetchAll(need.map(function (k) {
      return { url: 'https://drive.google.com/thumbnail?sz=w240&id=' + keys[k], headers: auth, muteHttpExceptions: true, followRedirects: true };
    })).forEach(function (res, i) {
      const type = String(res.getHeaders()['Content-Type'] || res.getHeaders()['content-type'] || '');
      if (res.getResponseCode() !== 200 || !/^image\//.test(type)) return;
      const b = res.getBlob(), d = 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes());
      IMG_MEMO_[need[i]] = d;
      if (d.length < 95000) { try { cache.put(need[i], d, 21600); } catch (e) {} }
    });
  } catch (e) {}
}

/** Trả ảnh dạng base64 (dùng cho bill & khi link thumbnail không hiển thị được) */
function getImageData(ref) {
  if (!ref) return '';
  const cache = CacheService.getScriptCache();
  const key = imgKey_(ref);
  const hit = IMG_MEMO_[key] || cache.get(key);
  if (hit) return hit;

  // Lấy ảnh NHỎ (khoảng 200px) thay vì file gốc: ảnh chụp điện thoại thường 2-5MB nên trước đây bị bỏ qua
  const isUrl = /^https?:/.test(ref);
  const tries = isUrl ? [ref] : [
    'https://drive.google.com/thumbnail?sz=w240&id=' + ref,
    'https://lh3.googleusercontent.com/d/' + ref + '=w240'
  ];
  let blob = null;
  for (let i = 0; i < tries.length && !blob; i++) {
    try {
      const opt = { muteHttpExceptions: true, followRedirects: true };
      if (!isUrl) opt.headers = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
      const res = UrlFetchApp.fetch(tries[i], opt);
      const type = String(res.getHeaders()['Content-Type'] || res.getHeaders()['content-type'] || '');
      if (res.getResponseCode() === 200 && /^image\//.test(type)) blob = res.getBlob();
    } catch (e) {}
  }
  if (!blob && !isUrl) {
    try {
      const f = DriveApp.getFileById(ref);
      blob = f.getThumbnail() || (f.getSize() < 1500000 ? f.getBlob() : null);
    } catch (e) {}
  }
  if (!blob) return '';
  const bytes = blob.getBytes();
  if (bytes.length > 1500000) return '';
  const data = 'data:' + (blob.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(bytes);
  if (data.length < 95000) { try { cache.put(key, data, 21600); } catch (e) {} }
  return data;
}

function shopInfo_(cfg) {
  const keys = ['ten_shop', 'sdt', 'dia_chi', 'facebook', 'instagram', 'ngan_hang', 'ma_bin', 'so_tai_khoan', 'chu_tai_khoan', 'loi_cam_on'];
  const o = {};
  keys.forEach(function (k) { o[k] = cfg[k] == null ? '' : String(cfg[k]); });
  o.hien_anh = isTrue_(cfg.hien_anh_tren_bill);
  return o;
}

/* ======================= API CHO POPUP ======================= */
function getInitData(pin) { guard_(pin); return getInitData_(); }
function getInitData_() {
  const ss = ss_();
  const cfg = config_(ss);
  preload_(ss, ['SP', 'KH', 'KM', 'HT', 'DH']);

  const sp = table_(ss, 'SP'), c = sp.col;
  const products = [];
  const cell = function (r, h) { return c[h] === undefined || r[c[h]] == null ? '' : String(r[c[h]]).trim().replace(/\s+/g, ' '); };
  sp.rows.forEach(function (r) {
    const sku = String(r[c['SKU']]).trim();
    if (!sku || isTrue_(r[c['Ngừng bán']])) return;
    const group = cell(r, 'Nhóm SP'), color = cell(r, 'Màu / Mẫu'), size = cell(r, 'Size / Quy cách');
    const st = r[c['Tồn kho']];
    products.push({
      sku: sku,
      name: cell(r, 'Tên SP') || [group, color, size].filter(String).join(' - ') || sku,
      cat: cell(r, 'Danh mục') || 'Khác',
      price: Number(r[c['Giá bán']]) || 0,
      stock: (st === '' || st == null || !isFinite(Number(st))) ? -1 : Number(st),   // -1 = không theo dõi tồn
      track: !(st === '' || st == null || !isFinite(Number(st))),
      group: group, color: color, size: size, combo: comboNeed_(sp, r),
      img: imgInfo_(r[c['Ảnh']])
    });
  });

  const kh = table_(ss, 'KH'), k = kh.col;
  const customers = [];
  kh.rows.forEach(function (r) {
    const p = normPhone_(r[k['SĐT']]);
    if (!p) return;
    customers.push({
      ma: String(r[k['Mã KH']]), ten: String(r[k['Tên KH']]), sdt: p,
      dc: String(r[k['Địa chỉ']]), kenh: String(r[k['Kênh']]), sodon: Number(r[k['Số đơn']]) || 0
    });
  });

  const loyalty = { cfg: loyCfg_(cfg), tiers: tiers_(ss), map: ss.getSheetByName(TAB.DH) ? loyaltyMap_(table_(ss, 'DH'), new Date()) : {} };
  return { products: products, customers: customers, promos: promos_(ss), loyalty: loyalty, shop: shopInfo_(cfg), lists: { THANH_TOAN: THANH_TOAN, KENH: KENH } };
}

/** Tra khách mới nhất theo SĐT (gọi mỗi khi nhân viên gõ đủ 10 số) */
function lookupCustomer(sdt, pin) {
  guard_(pin);
  const ss = ss_(), ph = normPhone_(sdt);
  if (ph.length !== 10) return null;
  preload_(ss, ['KH', 'DH']);
  const kh = table_(ss, 'KH'), k = kh.col;
  const r = kh.rows.find(function (x) { return normPhone_(x[k['SĐT']]) === ph; });
  const loy = loyaltyMap_(table_(ss, 'DH'), new Date(), ph)[ph] || { s: 0, p: 0 };
  return {
    sdt: ph, loy: loy,
    c: r ? { ma: String(r[k['Mã KH']]), ten: String(r[k['Tên KH']]), sdt: ph, dc: String(r[k['Địa chỉ']]),
             kenh: String(r[k['Kênh']]), sodon: Number(r[k['Số đơn']]) || 0 } : null
  };
}

/**
 * p = { customer:{sdt,ten,dc,kenh}, items:[{sku,qty,price,note}], giam, ship, coc, cocMode:'paid'|'req', diem, tt, hen:'yyyy-mm-dd', note }
 */
function createOrder(p, pin) {
  guard_(pin);
  if (!p || !p.items || !p.items.length) throw new Error('Chưa chọn sản phẩm');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Đang có người lưu đơn, thử lại sau vài giây');

  let order;
  const ss = ss_();
  const cfg = config_(ss);
  try {
    const now = new Date();
    preload_(ss, ['SP', 'DH', 'KM', 'HT', 'KH', 'CT']);

    // ---- Sản phẩm
    const sp = table_(ss, 'SP'), sc = sp.col;
    const idx = {};
    sp.rows.forEach(function (r, i) { const s = String(r[sc['SKU']]).trim(); if (s) idx[s] = i; });
    const trackStock = isTrue_(cfg.tru_ton_kho);
    let stockTouched = false;
    let tamtinh = 0;
    const lines = [];

    p.items.forEach(function (it) {
      const cb = comboSku_(it.sku), i = idx[cb ? cb.base : String(it.sku).trim()];
      if (i === undefined) throw new Error('Không tìm thấy SKU ' + it.sku);
      const r = sp.rows[i], mon = comboParts_(sp, idx, r, cb), goc = String(r[sc['SKU']]).trim();
      const qty = Math.floor(Number(it.qty));
      if (!(qty > 0)) throw new Error('Số lượng không hợp lệ: ' + it.sku);
      const price = (it.price === '' || it.price == null) ? (Number(r[sc['Giá bán']]) || 0) : Math.round(Number(it.price));
      if (!(price >= 0)) throw new Error('Giá không hợp lệ: ' + it.sku);
      const amount = price * qty;
      tamtinh += amount;
      lines.push({
        sku: mon.length ? goc + ' [' + cb.parts.join(' + ') + ']' : goc, name: comboName_(sp, r, mon), qty: qty, price: price,
        amount: amount, note: String(it.note || '').trim(), ref: imgRef_(r[sc['Ảnh']]) || (mon.length ? imgRef_(mon[0][sc['Ảnh']]) : ''),
        g: sc['Nhóm SP'] === undefined ? '' : gkey_(r[sc['Nhóm SP']]), cb: mon.length > 0
      });
      (mon.length ? mon : [r]).forEach(function (x) {
        if (!trackStock || x[sc['Tồn kho']] === '') return;
        x[sc['Tồn kho']] = (Number(x[sc['Tồn kho']]) || 0) - qty;
        stockTouched = true;
      });
    });

    // ---- Khách (cần trước để tính hạng/điểm)
    const cus = p.customer || {};
    const sdt = normPhone_(cus.sdt);
    if (cus.sdt && String(cus.sdt).trim() && sdt.length !== 10) throw new Error('SĐT không hợp lệ (cần 10 số)');
    const dh = table_(ss, 'DH');
    const L = loyCfg_(cfg), tiers = tiers_(ss);
    const before = sdt ? (loyaltyMap_(dh, now, sdt)[sdt] || { s: 0, p: 0 }) : { s: 0, p: 0 };
    const tier = sdt ? tierOf_(tiers, before.s) : { name: '', pct: 0, comboPct: 0 };

    // ---- Tiền: tạm tính -> combo -> hạng -> điểm -> giảm tay -> + ship
    const km = comboCalc_(lines, promos_(ss));
    const loy = loyaltyCalc_(tamtinh - km.total, km.paid, tier, sdt ? p.diem : 0, before.p, L);
    const goods = loy.after - loy.ptsDisc;
    const giam = Math.min(Math.max(0, Math.round(Number(p.giam) || 0)), goods);
    const ship = Math.max(0, Math.round(Number(p.ship) || 0));
    const tong = goods - giam + ship;
    // cocMode 'req' = mới yêu cầu khách cọc (chưa nhận tiền) -> ghi "Cần cọc", QR ra đúng số cọc
    const cocAmt = Math.min(Math.max(0, Math.round(Number(p.coc) || 0)), tong);
    const canCoc = p.cocMode === 'req' ? cocAmt : 0;
    const coc = p.cocMode === 'req' ? 0 : cocAmt;
    const conlai = tong - coc;
    const earn = sdt ? Math.floor((goods - giam) / L.per) : 0;
    const after = { s: before.s + goods - giam, p: before.p - loy.used + earn };
    const newTier = sdt ? tierOf_(tiers, after.s).name : '';

    const ct = table_(ss, 'CT');   // đọc hết các tab trước, từ đây trở xuống chỉ ghi

    // ---- Khách hàng
    let ten = String(cus.ten || '').trim(), dc = String(cus.dc || '').trim(), maKH = '';
    const kenh = String(cus.kenh || '').trim();

    if (sdt) {
      const kh = table_(ss, 'KH'), kc = kh.col;
      const ri = kh.rows.findIndex(function (r) { return normPhone_(r[kc['SĐT']]) === sdt; });
      if (ri > -1) {
        const r = kh.rows[ri];
        maKH = String(r[kc['Mã KH']]);
        if (!ten) ten = String(r[kc['Tên KH']]);
        if (!dc) dc = String(r[kc['Địa chỉ']]);
        r[kc['Số đơn']] = (Number(r[kc['Số đơn']]) || 0) + 1;
        r[kc['Tổng chi tiêu']] = (Number(r[kc['Tổng chi tiêu']]) || 0) + (tong - ship);   // không tính phí ship
        r[kc['Đơn gần nhất']] = now;
        if (kc['Hạng'] !== undefined) r[kc['Hạng']] = newTier;
        if (kc['Điểm'] !== undefined) r[kc['Điểm']] = after.p;
        if (!String(r[kc['Tên KH']]).trim() && ten) r[kc['Tên KH']] = ten;
        if (!String(r[kc['Địa chỉ']]).trim() && dc) r[kc['Địa chỉ']] = dc;
        if (!String(r[kc['Kênh']]).trim() && kenh) r[kc['Kênh']] = kenh;   // kênh khách = kênh ĐẦU TIÊN (first touch), không ghi đè
        if (!maKH) { maKH = nextKhId_(kh); r[kc['Mã KH']] = maKH; }
        kh.sh.getRange(ri + 2, 1, 1, r.length).setValues(cells_([r]));
      } else {
        maKH = nextKhId_(kh);
        append_(kh, [toRow_(kh, {
          'Mã KH': maKH, 'Tên KH': ten, 'SĐT': sdt, 'Địa chỉ': dc, 'Kênh': kenh, 'Ngày tạo': now,
          'Số đơn': 1, 'Tổng chi tiêu': tong - ship, 'Đơn gần nhất': now, 'Hạng': newTier, 'Điểm': after.p
        })]);
      }
    }

    // ---- Đơn hàng
    const orderId = nextOrderId_(dh, now, ct);
    let hen = '';
    if (p.hen) {
      const m = String(p.hen).match(/^(\d{4})-(\d{2})-(\d{2})$/);
      // KHÔNG đổi múi giờ Sheet ở đây: đổi ngay trước khi ghi có thể làm các ô ngày bị trống. Việc đó nằm ở setup().
      if (m) hen = Utilities.parseDate(m[1] + '-' + m[2] + '-' + m[3], TZ, 'yyyy-MM-dd');
    }
    const tt = THANH_TOAN.indexOf(p.tt) > -1 ? p.tt : THANH_TOAN[0];
    const note = String(p.note || '').trim();
    const summary = lines.map(function (l) { return l.name + ' x' + l.qty + (l.note ? ' (' + l.note + ')' : ''); }).join('; ');

    const dhRow = append_(dh, [toRow_(dh, {
      'Mã đơn': orderId, 'Ngày tạo': now, 'Mã KH': maKH, 'Tên KH': ten, 'SĐT': sdt, 'Địa chỉ giao': dc,
      'Sản phẩm': summary, 'Tạm tính': tamtinh, 'Giảm giá': giam + km.total + loy.tierDisc + loy.ptsDisc, 'Giảm KM': km.total, 'Khuyến mãi': kmText_(km),
      'Hạng': tier.name, 'Giảm hạng': loy.tierDisc, 'Điểm dùng': loy.used, 'Giảm điểm': loy.ptsDisc, 'Điểm cộng': earn,
      'Phí ship': ship, 'Tổng': tong,
      'Đã cọc': coc, 'Cần cọc': canCoc, 'Còn lại': conlai, 'Kênh': kenh, 'Thanh toán': tt, 'Trạng thái': TRANG_THAI[0],
      'Trạng thái thanh toán': (tong > 0 && coc >= tong) ? 'Đã thanh toán' : (coc > 0 ? 'Đã cọc' : 'Chưa thanh toán'),
      'Ngày hẹn giao': hen, 'Ghi chú': note
    })]);

    append_(ct, lines.map(function (l) {
      return toRow_(ct, {
        'Mã đơn': orderId, 'Ngày': now, 'SKU': l.sku, 'Tên SP': l.name, 'SL': l.qty,
        'Đơn giá': l.price, 'Thành tiền': l.amount, 'Ghi chú dòng': l.note
      });
    }));

    if (stockTouched && sp.rows.length) {
      sp.sh.getRange(2, sc['Tồn kho'] + 1, sp.rows.length, 1)
        .setValues(sp.rows.map(function (r) { return [r[sc['Tồn kho']]]; }));
    }

    SpreadsheetApp.flush();
    ensureDates_(dh, dhRow, { 'Ngày tạo': now, 'Ngày hẹn giao': hen });

    order = {
      ma: orderId, ngay: fmtDate_(now, true), maKH: maKH, ten: ten, sdt: sdt, dc: dc, kenh: kenh,
      hen: hen ? fmtDate_(hen) : '', tt: tt, note: note,
      tamtinh: tamtinh, giam: giam, km: km.total, kmText: kmText_(km),
      hang: tier.name, hangPct: tier.pct, giamHang: loy.tierDisc, diemDung: loy.used, giamDiem: loy.ptsDisc,
      diemCong: earn, diemDu: sdt ? after.p : null, hangMoi: newTier, loyalty: sdt ? after : null, ship: ship, tong: tong, coc: coc, canCoc: canCoc, conlai: conlai,
      items: lines
    };
  } finally {
    lock.releaseLock();
  }
  return decorateBill_(order, cfg);
}

function nextKhId_(kh) {
  let max = 0;
  kh.rows.forEach(function (r) {
    const m = String(r[kh.col['Mã KH']]).match(/KH(\d+)/);
    if (m) max = Math.max(max, Number(m[1]));
  });
  return 'KH' + ('0000' + (max + 1)).slice(-4);
}

/** Tính cả mã trong ChiTietDon: xoá đơn ở DonHang thì số cũ không bị cấp lại cho đơn khác */
function nextOrderId_(dh, now, ct) {
  const prefix = 'DH' + Utilities.formatDate(now, TZ, 'yyMMdd') + '-';
  let max = 0;
  [dh, ct].forEach(function (t) {
    t.rows.forEach(function (r) {
      const s = String(r[t.col['Mã đơn']]).trim();
      if (s.indexOf(prefix) === 0) max = Math.max(max, Number(s.slice(prefix.length)) || 0);
    });
  });
  const xoa = String(PropertiesService.getScriptProperties().getProperty('MA_XOA') || '');   // xem deleteOrder
  if (xoa.indexOf(prefix) === 0) max = Math.max(max, Number(xoa.slice(prefix.length)) || 0);
  return prefix + ('000' + (max + 1)).slice(-3);
}

function getBill(orderId, pin) { guard_(pin); return getBill_(orderId); }
function getBill_(orderId) {
  const ss = ss_();
  const cfg = config_(ss);
  const dh = table_(ss, 'DH'), c = dh.col;
  let r = null;
  for (let i = dh.rows.length - 1; i >= 0; i--) {
    if (String(dh.rows[i][c['Mã đơn']]).trim() === orderId) { r = dh.rows[i]; break; }
  }
  if (!r) throw new Error('Không tìm thấy đơn ' + orderId);

  const sp = table_(ss, 'SP');
  const imgBySku = {};
  sp.rows.forEach(function (x) { imgBySku[String(x[sp.col['SKU']]).trim()] = imgRef_(x[sp.col['Ảnh']]); });

  const ct = table_(ss, 'CT'), k = ct.col;
  const items = ct.rows.filter(function (x) { return String(x[k['Mã đơn']]).trim() === orderId; }).map(function (x) {
    const sku = String(x[k['SKU']]).trim(), cb = comboSku_(sku);
    return {
      sku: sku, name: String(x[k['Tên SP']]), qty: Number(x[k['SL']]) || 0, price: Number(x[k['Đơn giá']]) || 0,
      amount: Number(x[k['Thành tiền']]) || 0, note: String(x[k['Ghi chú dòng']] || ''), ref: imgBySku[sku] || (cb && (imgBySku[cb.base] || imgBySku[cb.parts[0]])) || ''
    };
  });

  const num = function (h) { return c[h] === undefined ? 0 : Number(r[c[h]]) || 0; };
  return decorateBill_({
    ma: orderId, ngay: fmtDate_(r[c['Ngày tạo']], true), maKH: String(r[c['Mã KH']]), ten: String(r[c['Tên KH']]),
    sdt: normPhone_(r[c['SĐT']]), dc: String(r[c['Địa chỉ giao']]), hen: fmtDate_(r[c['Ngày hẹn giao']]),
    tt: String(r[c['Thanh toán']]), note: String(r[c['Ghi chú']]), trangthai: String(r[c['Trạng thái']]),
    tamtinh: Number(r[c['Tạm tính']]) || 0, ship: Number(r[c['Phí ship']]) || 0,
    km: num('Giảm KM'),
    kmText: c['Khuyến mãi'] === undefined ? '' : String(r[c['Khuyến mãi']] || ''),
    hang: c['Hạng'] === undefined ? '' : String(r[c['Hạng']] || ''),
    giamHang: num('Giảm hạng'), diemDung: num('Điểm dùng'), giamDiem: num('Giảm điểm'), diemCong: num('Điểm cộng'),
    giam: (Number(r[c['Giảm giá']]) || 0) - num('Giảm KM') - num('Giảm hạng') - num('Giảm điểm'),
    tong: Number(r[c['Tổng']]) || 0, coc: Number(r[c['Đã cọc']]) || 0, canCoc: num('Cần cọc'), conlai: Number(r[c['Còn lại']]) || 0,
    link: String(r[c['Link bill']] || ''), items: items, reprint: true
  }, cfg);
}

function decorateBill_(o, cfg) {
  o.shop = shopInfo_(cfg);
  warmImages_([cfg.logo ? imgRef_(cfg.logo) : ''].concat(o.shop.hien_anh ? o.items.map(function (l) { return l.ref; }) : []));
  o.logo = cfg.logo ? getImageData(imgRef_(cfg.logo)) : '';
  o.items.forEach(function (l) {
    l.img = (o.shop.hien_anh && l.ref) ? getImageData(l.ref) : '';
    delete l.ref;
  });
  return o;
}

/** Lưu PNG/PDF (base64 từ popup) vào Drive, ghi link vào cột Link bill */
function saveBillFile(orderId, dataUrl, ext, pin) {
  guard_(pin);
  const m = String(dataUrl).match(/^data:([^;,]+)[^,]*;base64,(.+)$/);
  if (!m) throw new Error('Dữ liệu file không hợp lệ');
  const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], orderId + '.' + ext);
  const ss = ss_();
  const cfg = config_(ss);
  const fid = driveId_(cfg.thu_muc_bill);
  const folder = fid ? DriveApp.getFolderById(fid) : DriveApp.getRootFolder();
  const file = folder.createFile(blob);
  const url = file.getUrl();

  const dh = table_(ss, 'DH');
  for (let i = dh.rows.length - 1; i >= 0; i--) {
    if (String(dh.rows[i][dh.col['Mã đơn']]).trim() === orderId) {
      dh.sh.getRange(i + 2, dh.col['Link bill'] + 1).setValue(url);
      break;
    }
  }
  return url;
}

/* ======================= ĐỒNG BỘ ẢNH ======================= */
function syncImages() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActive();
  const cfg = config_(ss);
  const fid = driveId_(cfg.thu_muc_anh);
  if (!fid) { ui.alert('Chưa điền link thư mục ảnh (key thu_muc_anh) ở tab CauHinh.'); return; }

  const map = {};
  let notShared = 0;
  const files = DriveApp.getFolderById(fid).getFiles();
  while (files.hasNext()) {
    const f = files.next();
    if (!/^image\//.test(f.getMimeType())) continue;
    map[f.getName().replace(/\.[^.]+$/, '').trim().toUpperCase()] = f.getId();
    try {
      const a = f.getSharingAccess();
      if (a !== DriveApp.Access.ANYONE_WITH_LINK && a !== DriveApp.Access.ANYONE) notShared++;
    } catch (e) {}
  }

  const sp = table_(ss, 'SP'), c = sp.col;
  let ok = 0;
  const missing = [];
  const used = {};
  const out = sp.rows.map(function (r) {
    const sku = String(r[c['SKU']]).trim();
    const cur = r[c['Ảnh']];
    if (!sku) return [cur];
    const id = map[sku.toUpperCase()];
    if (id) { ok++; used[sku.toUpperCase()] = 1; return ['https://drive.google.com/file/d/' + id + '/view']; }
    if (!String(cur).trim()) missing.push(sku);
    return [cur];
  });
  if (out.length) sp.sh.getRange(2, c['Ảnh'] + 1, out.length, 1).setValues(out);
  const orphan = Object.keys(map).filter(function (k) { return !used[k]; });

  ui.alert('🖼 Đồng bộ ảnh',
    '✅ Khớp ảnh: ' + ok + ' SKU\n' +
    (missing.length ? '⚠️ Chưa có ảnh (' + missing.length + '): ' + missing.slice(0, 20).join(', ') + (missing.length > 20 ? '…' : '') + '\n' : '') +
    (orphan.length ? '❓ File không khớp SKU nào (' + orphan.length + '): ' + orphan.slice(0, 20).join(', ') + '\n' : '') +
    (notShared ? '🔒 ' + notShared + ' file chưa chia sẻ "Bất kỳ ai có link" → popup vẫn hiện nhưng tải chậm hơn.' : ''),
    ui.ButtonSet.OK);
}





/* ---------- LỊCH GIAO HÀNG (menu 🧾 Đơn hàng > 📅 Lịch giao hàng) ---------- */
function openLichGiao() {
  const html = HtmlService.createHtmlOutputFromFile('LichGiao').setWidth(1240).setHeight(700);
  SpreadsheetApp.getUi().showModalDialog(html, 'Lịch giao hàng');
}

/** Các đơn có ngày hẹn giao (bỏ đơn đã huỷ), cho màn hình lịch. */
function getSchedule() {
  const ss = ss_();
  preload_(ss, ['DH', 'CT']);
  const dh = table_(ss, 'DH'), c = dh.col, lines = {};
  ctLines_(table_(ss, 'CT')).forEach(function (l) { (lines[l.ma] = lines[l.ma] || []).push(l); });
  const val = (r, k) => (c[k] === undefined ? '' : r[c[k]]);
  const out = [];
  dh.rows.forEach(function (r) {
    const hen = val(r, 'Ngày hẹn giao'), st = String(val(r, 'Trạng thái') || '').trim();
    if (!(hen instanceof Date) || st === 'Đã hủy' || !String(val(r, 'Mã đơn')).trim()) return;
    out.push({
      ma: String(val(r, 'Mã đơn')).trim(), hen: Utilities.formatDate(hen, TZ, 'yyyy-MM-dd'), st: st || 'Chờ xác nhận',
      ten: String(val(r, 'Tên KH') || ''), sdt: normPhone_(val(r, 'SĐT')), dc: String(val(r, 'Địa chỉ giao') || ''),
      sp: String(val(r, 'Sản phẩm') || ''), tong: Number(val(r, 'Tổng')) || 0, conlai: Number(val(r, 'Còn lại')) || 0,
      tt: String(val(r, 'Thanh toán') || ''), kenh: String(val(r, 'Kênh') || ''), note: String(val(r, 'Ghi chú') || ''),
      tam: Number(val(r, 'Tạm tính')) || 0, giam: Number(val(r, 'Giảm giá')) || 0, ship: Number(val(r, 'Phí ship')) || 0, coc: Number(val(r, 'Đã cọc')) || 0,
      items: orderLines_(lines[String(val(r, 'Mã đơn')).trim()] || [], Number(val(r, 'Tạm tính')) || 0).map(function (l) { return { n: l.n, q: l.q, p: l.p, a: l.a, g: l.g }; })
    });
  });
  return out;
}

/** Mọi đơn (kể cả đã hủy / chưa hẹn ngày) kèm danh sách món, mới nhất trước. Cho màn Đơn hàng trong app. */
function getOrders(pin) {
  guard_(pin);
  const ss = ss_();
  preload_(ss, ['DH', 'CT']);
  const dh = table_(ss, 'DH'), lines = {};
  ctLines_(table_(ss, 'CT')).forEach(function (l) { (lines[l.ma] = lines[l.ma] || []).push(l); });
  const out = [];
  dh.rows.forEach(function (r) {
    const ma = String(r[dh.col['Mã đơn']]).trim();
    if (ma) out.push(orderView_(dh, r, lines[ma] || []));
  });
  return out.sort(function (a, b) { return b.ngay.localeCompare(a.ngay) || b.ma.localeCompare(a.ma); });
}

// Các dòng ChiTietDon (của 1 đơn nếu có ma). i = vị trí dòng trong t.rows
function ctLines_(t, ma) {
  const k = t.col, out = [];
  t.rows.forEach(function (r, i) {
    const id = String(r[k['Mã đơn']]).trim(), d = r[k['Ngày']];
    if (!id || (ma && id !== ma)) return;
    out.push({ ma: id, i: i, t: d instanceof Date ? d.getTime() : 0, s: String(r[k['SKU']]).trim(), n: String(r[k['Tên SP']] || r[k['SKU']] || ''),
      q: Number(r[k['SL']]) || 0, p: Number(r[k['Đơn giá']]) || 0, a: Number(r[k['Thành tiền']]) || 0, g: String(r[k['Ghi chú dòng']] || '') });
  });
  return out;
}

function orderView_(dh, r, lines) {
  const c = dh.col;
  const val = function (h) { return c[h] === undefined || r[c[h]] == null ? '' : r[c[h]]; };
  const day = function (v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : ''; };
  const num = function (h) { return Number(val(h)) || 0; };
  const ma = String(val('Mã đơn')).trim(), tao = val('Ngày tạo'), m = ma.match(/^DH(\d\d)(\d\d)(\d\d)/);
  return {
    ma: ma, ngay: day(tao) || (m ? '20' + m[1] + '-' + m[2] + '-' + m[3] : ''),   // ô Ngày tạo trống thì lấy ngày trong mã đơn
    gio: tao instanceof Date ? Utilities.formatDate(tao, TZ, 'HH:mm') : '', hen: day(val('Ngày hẹn giao')),
    st: String(val('Trạng thái')).trim() || TRANG_THAI[0], ttt: String(val('Trạng thái thanh toán')).trim(),
    ten: String(val('Tên KH')), sdt: normPhone_(val('SĐT')), dc: String(val('Địa chỉ giao')), kenh: String(val('Kênh')),
    tt: String(val('Thanh toán')), note: String(val('Ghi chú')),
    giam: num('Giảm giá'), ship: num('Phí ship'), tong: num('Tổng'), coc: num('Đã cọc'), conlai: num('Còn lại'),
    tam: num('Tạm tính'), km: num('Giảm KM'), kmText: String(val('Khuyến mãi')), hang: String(val('Hạng')), hg: num('Giảm hạng'), pd: num('Giảm điểm'),
    items: orderLines_(lines, num('Tạm tính')).map(function (l) { return { s: l.s, n: l.n, q: l.q, p: l.p, a: l.a, g: l.g }; })
  };
}

/** Mã đơn từng bị dùng lại thì ChiTietDon có dòng của cả 2 đơn: chỉ lấy lần ghi sau cùng, nếu lần đó mới khớp Tạm tính. */
function orderLines_(ls, tam) {
  const sum = function (a) { return a.reduce(function (s, l) { return s + l.a; }, 0); };
  if (sum(ls) !== tam) {
    const last = Math.max.apply(null, ls.map(function (l) { return l.t; }).concat(0));
    const only = ls.filter(function (l) { return l.t === last; });
    if (sum(only) === tam) return only;
  }
  return ls;
}

/* ======================= SỬA ĐƠN (màn Đơn hàng trong app) ======================= */
const HOAN_KHO = 'Đã hoàn kho';   // TRUE = đơn hủy trong app, hàng đã cộng lại vào kho

/**
 * Sửa đơn. p chỉ chứa ô cần đổi, ô không gửi thì giữ nguyên:
 *   st, hen ('yyyy-mm-dd' | ''), note, ten, sdt, dc, kenh, tt, ship, giam (giảm tay), coc + cocCu, items: [{s, n, q, p, g}]
 * - Đổi món: tính lại combo, giảm hạng (giữ hạng lúc đặt), giữ số điểm đã dùng, chỉnh tồn kho theo phần chênh.
 * - Hủy đơn: cộng hàng lại kho. Mở lại đơn đã hủy: trừ kho lần nữa.
 * Gửi lại cùng nội dung (mạng rớt) vẫn ra cùng kết quả. Trả về đơn sau khi sửa, dạng như getOrders;
 * items = null nghĩa là món không đổi (không đọc ChiTietDon cho nhanh).
 */
function updateOrder(ma, p, pin) {
  guard_(pin);
  p = p || {}; ma = String(ma || '').trim();
  const has = function (k) { return p[k] !== undefined && p[k] !== null; };
  const tien = function (k, ten) { const n = Math.round(Number(p[k])); if (!(n >= 0)) throw new Error(ten + ' không hợp lệ'); return n; };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Đang có đơn khác được lưu, thử lại sau vài giây');
  try {
    const ss = ss_(), cfg = config_(ss);
    preload_(ss, has('items') ? ['DH', 'CT', 'SP', 'KM', 'HT', 'KH'] : p.st === 'Đã hủy' ? ['DH', 'CT', 'SP', 'HT', 'KH']
      : has('giam') || has('sdt') || has('ten') || has('dc') ? ['DH', 'HT', 'KH'] : ['DH']);
    const dh = table_(ss, 'DH'), c = dh.col;
    let ri = -1;
    for (let i = dh.rows.length - 1; i >= 0 && ri < 0; i--) if (String(dh.rows[i][c['Mã đơn']]).trim() === ma) ri = i;
    if (!ma || ri < 0) throw new Error('Không tìm thấy đơn ' + ma);
    const r = dh.rows[ri], old = r.slice(), HUY = 'Đã hủy';
    const stCu = String(old[c['Trạng thái']]).trim(), daHoan = c[HOAN_KHO] !== undefined && isTrue_(old[c[HOAN_KHO]]);
    const doiMon = has('items'), doiKho = doiMon || (has('st') && p.st !== stCu && (p.st === HUY || stCu === HUY || daHoan));
    const ct = doiKho ? table_(ss, 'CT') : null, ctAll = ct ? ctLines_(ct, ma) : [];
    const cu = orderView_(dh, old, ctAll), chg = {};
    const set = function (h, v) { if (c[h] !== undefined) { r[c[h]] = v; chg[h] = v; } };
    const num = function (h) { return c[h] === undefined ? 0 : Number(old[c[h]]) || 0; };

    // ---- Ô chữ
    const st = has('st') ? String(p.st) : cu.st;
    if (has('st')) { if (TRANG_THAI.indexOf(st) < 0) throw new Error('Trạng thái không hợp lệ'); if (st !== cu.st) set('Trạng thái', st); }
    if (has('tt')) { if (THANH_TOAN.indexOf(p.tt) < 0) throw new Error('Hình thức thanh toán không hợp lệ'); set('Thanh toán', p.tt); }
    if (has('kenh')) { if (p.kenh && KENH.indexOf(p.kenh) < 0) throw new Error('Kênh không hợp lệ'); set('Kênh', p.kenh); }
    [['note', 'Ghi chú'], ['ten', 'Tên KH'], ['dc', 'Địa chỉ giao']].forEach(function (x) { if (has(x[0])) set(x[1], String(p[x[0]]).trim()); });
    let hen = null;
    if (has('hen')) {
      if (p.hen && !/^\d{4}-\d{2}-\d{2}$/.test(p.hen)) throw new Error('Ngày hẹn giao không hợp lệ');
      hen = p.hen ? Utilities.parseDate(p.hen, TZ, 'yyyy-MM-dd') : '';
      set('Ngày hẹn giao', hen);
    }
    let sdt = cu.sdt;
    if (has('sdt')) {
      sdt = normPhone_(p.sdt);
      if (String(p.sdt).trim() && sdt.length !== 10) throw new Error('SĐT không hợp lệ (cần 10 số)');
      if (sdt !== cu.sdt && num('Điểm dùng') > 0) throw new Error('Đơn này đã trừ điểm của khách cũ nên không đổi SĐT được');
      if (sdt !== cu.sdt) set('SĐT', sdt);
    }

    // ---- Món
    const sp = doiKho ? table_(ss, 'SP') : null, sc = sp && sp.col, idx = {};
    if (sp) sp.rows.forEach(function (x, i) { const k = String(x[sc['SKU']]).trim(); if (k) idx[k] = i; });
    let lines = cu.items;
    if (doiMon) {
      if (!p.items.length) throw new Error('Đơn phải còn ít nhất 1 sản phẩm. Muốn bỏ cả đơn thì chuyển sang Đã hủy');
      lines = p.items.map(function (it) {
        const sku = String(it.s || '').trim(), q = Math.floor(Number(it.q)), gia = Math.round(Number(it.p)), cb = comboSku_(sku), x = sp.rows[idx[cb ? cb.base : sku]];
        const truoc = cu.items.filter(function (l) { return l.s === sku && (sku || l.n === it.n); })[0];
        if (!x && !truoc) throw new Error('Không tìm thấy SKU ' + sku);
        if (!(q > 0)) throw new Error('Số lượng không hợp lệ: ' + (it.n || sku));
        if (!(gia >= 0)) throw new Error('Giá không hợp lệ: ' + (it.n || sku));
        const mon = truoc ? [] : comboParts_(sp, idx, x, cb);
        return { s: sku, n: truoc ? truoc.n : comboName_(sp, x, mon), cb: !!cb, q: q, p: gia, a: q * gia, g: String(it.g || '').trim(),
          grp: x && sc['Nhóm SP'] !== undefined ? gkey_(x[sc['Nhóm SP']]) : '' };
      });
    }

    let _h = null;
    const hangs = function () { return _h || (_h = tiers_(ss)); };

    // ---- Tiền
    const giamCu = cu.giam - cu.km - cu.hg - cu.pd;
    const ship = has('ship') ? tien('ship', 'Phí ship') : cu.ship;
    let giam = has('giam') ? tien('giam', 'Giảm giá') : giamCu, tong = cu.tong;
    if (doiMon) {
      const tam = lines.reduce(function (s, l) { return s + l.a; }, 0);
      const km = comboCalc_(lines.map(function (l) { return { g: l.grp, price: l.p, qty: l.q, cb: l.cb }; }), promos_(ss));
      const hang = cu.hang ? hangs().filter(function (t) { return t.name === cu.hang; })[0] : null;
      const hg = hang ? loyaltyCalc_(tam - km.total, km.paid, hang, 0, 0, loyCfg_(cfg)).tierDisc : 0;
      const pd = Math.min(cu.pd, tam - km.total - hg);
      giam = Math.min(Math.max(giam, 0), tam - km.total - hg - pd);
      tong = tam - km.total - hg - pd - giam + ship;
      set('Sản phẩm', lines.map(function (l) { return l.n + ' x' + l.q + (l.g ? ' (' + l.g + ')' : ''); }).join('; '));
      set('Tạm tính', tam); set('Giảm KM', km.total); set('Khuyến mãi', kmText_(km)); set('Giảm hạng', hg); set('Giảm điểm', pd);
      set('Giảm giá', km.total + hg + pd + giam); set('Phí ship', ship);
    } else if (has('ship') || has('giam')) {   // không đổi món: chỉ cộng trừ phần chênh, giữ nguyên các khoản khác
      giam = Math.min(giam, giamCu + cu.tong - cu.ship);
      tong = cu.tong + (ship - cu.ship) - (giam - giamCu);
      set('Giảm giá', cu.giam + giam - giamCu); set('Phí ship', ship);
    }
    let coc = cu.coc;
    if (has('coc')) {
      coc = tien('coc', 'Số tiền đã trả');
      // SePay có thể vừa cộng tiền trong lúc đang sửa -> không ghi đè
      if (has('cocCu') && Number(p.cocCu) !== cu.coc && coc !== cu.coc) throw new Error('Đơn vừa có thêm tiền chuyển khoản. Đóng ra, tải lại rồi sửa tiếp');
    }
    const doiTien = doiMon || has('ship') || has('giam') || has('coc');
    if (doiTien) {
      set('Tổng', tong); set('Đã cọc', coc); set('Còn lại', Math.max(tong - coc, 0));
      if (num('Cần cọc') > tong) set('Cần cọc', tong);
      set('Trạng thái thanh toán', tong > 0 && coc >= tong ? 'Đã thanh toán' : coc > 0 ? 'Đã cọc' : 'Chưa thanh toán');
    }
    const doiHang = doiMon || has('giam');   // tiền hàng đổi thì điểm và chi tiêu của khách đổi theo
    if (doiHang || sdt !== cu.sdt) set('Điểm cộng', sdt ? Math.max(0, Math.floor((tong - ship) / loyCfg_(cfg).per)) : 0);

    // Đọc hồ sơ khách ngay từ đây: từ dưới này trở đi chỉ ghi
    const doiKhach = doiHang || has('sdt') || has('ten') || has('dc') || (st === HUY) !== (cu.st === HUY);
    const kh = doiKhach && (sdt || cu.sdt) ? table_(ss, 'KH') : null;
    if (kh) hangs();

    // ---- Kho: phần đang giữ trước và sau khi sửa
    if (doiKho && isTrue_(cfg.tru_ton_kho)) {
      const huy = st === HUY, lech = {};
      if (!daHoan) cu.items.forEach(function (l) { addQty_(lech, l.s, l.q); });
      if (!huy) lines.forEach(function (l) { addQty_(lech, l.s, -l.q); });
      Object.keys(lech).forEach(function (k) {
        const x = sp.rows[idx[k]];
        if (!lech[k] || !x || String(x[sc['Tồn kho']]).trim() === '' || !isFinite(Number(x[sc['Tồn kho']]))) return;
        sp.sh.getRange(idx[k] + 2, sc['Tồn kho'] + 1).setValue(Number(x[sc['Tồn kho']]) + lech[k]);
      });
      if (huy !== daHoan) { optCol_(dh, HOAN_KHO); set(HOAN_KHO, huy); }
    }

    // ---- Ghi DonHang (chỉ các ô đã đổi), rồi ChiTietDon
    Object.keys(chg).forEach(function (h) { dh.sh.getRange(ri + 2, c[h] + 1).setValue(cell_(chg[h])); });
    if (doiMon) {
      const tao = old[c['Ngày tạo']], ngay = tao instanceof Date ? tao : ctAll.length ? new Date(ctAll[ctAll.length - 1].t) : new Date();
      const rows = lines.map(function (l, i) {
        const x = ctAll[i] ? ct.rows[ctAll[i].i].slice() : ct.headers.map(function () { return ''; });
        const v = { 'Mã đơn': ma, 'Ngày': ngay, 'SKU': l.s, 'Tên SP': l.n, 'SL': l.q, 'Đơn giá': l.p, 'Thành tiền': l.a, 'Ghi chú dòng': l.g };
        Object.keys(v).forEach(function (h) { x[ct.col[h]] = v[h]; });
        return x;
      });
      rows.slice(0, ctAll.length).forEach(function (x, i) { ct.sh.getRange(ctAll[i].i + 2, 1, 1, x.length).setValues(cells_([x])); });
      append_(ct, rows.slice(ctAll.length));
      deleteRows_(ss, ct, ctAll.slice(rows.length).map(function (l) { return l.i + 2; }), ma, rows.length);
    }

    // ---- Khách hàng
    if (kh) {
      const maKH = syncCustomer_(kh, hangs(), dh, sdt, r, cu);
      if (sdt !== cu.sdt) {
        dh.sh.getRange(ri + 2, c['Mã KH'] + 1).setValue(maKH);
        if (cu.sdt) syncCustomer_(kh, hangs(), dh, cu.sdt, null, cu);
      }
    }
    SpreadsheetApp.flush();
    if (hen) ensureDates_(dh, ri + 2, { 'Ngày hẹn giao': hen });
    const kq = orderView_(dh, r, lines.map(function (l) { return { s: l.s, n: l.n, q: l.q, p: l.p, a: l.a, g: l.g, t: 0 }; }));
    if (!ct) kq.items = null;
    return kq;
  } finally { lock.releaseLock(); }
}

/**
 * Xoá hẳn đơn: dòng ở DonHang và các món ở ChiTietDon. Cộng hàng lại kho (trừ khi đơn hủy đã hoàn kho), tính lại khách.
 * Không còn đơn thì coi như đã xoá (gửi lại khi mạng rớt vẫn ổn). Sổ ThanhToan giữ nguyên vì là tiền thật đã nhận.
 */
function deleteOrder(ma, pin) {
  guard_(pin);
  ma = String(ma || '').trim();
  if (!/^DH\d{6}-\d{3,}$/.test(ma)) throw new Error('Mã đơn không hợp lệ');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Đang có đơn khác được lưu, thử lại sau vài giây');
  try {
    const ss = ss_(), cfg = config_(ss);
    preload_(ss, ['DH', 'CT', 'SP', 'KH', 'HT']);
    const dh = table_(ss, 'DH'), c = dh.col, ct = table_(ss, 'CT'), sp = table_(ss, 'SP'), sc = sp.col, kh = table_(ss, 'KH'), hangs = tiers_(ss);
    let ri = -1;
    for (let i = dh.rows.length - 1; i >= 0 && ri < 0; i--) if (String(dh.rows[i][c['Mã đơn']]).trim() === ma) ri = i;
    if (ri < 0) return { ma: ma, xoa: true };
    const r = dh.rows[ri], ctAll = ctLines_(ct, ma), cu = orderView_(dh, r, ctAll);

    // Nhớ mã lớn nhất đã xoá: số này không cấp lại, khách cầm QR cũ chuyển tiền sẽ không rơi vào đơn khác
    const props = PropertiesService.getScriptProperties();
    if (ma > String(props.getProperty('MA_XOA') || '')) props.setProperty('MA_XOA', ma);

    if (isTrue_(cfg.tru_ton_kho) && !(c[HOAN_KHO] !== undefined && isTrue_(r[c[HOAN_KHO]]))) {
      const tra = {};
      cu.items.forEach(function (l) { addQty_(tra, l.s, l.q); });
      sp.rows.forEach(function (x, i) {
        const k = String(x[sc['SKU']]).trim(), t = x[sc['Tồn kho']];
        if (k && tra[k] && String(t).trim() !== '' && isFinite(Number(t))) sp.sh.getRange(i + 2, sc['Tồn kho'] + 1).setValue(Number(t) + tra[k]);
      });
    }
    dh.rows.splice(ri, 1);
    if (cu.sdt) syncCustomer_(kh, hangs, dh, cu.sdt, null, cu);
    deleteRows_(ss, ct, ctAll.map(function (l) { return l.i + 2; }), ma, 0);
    deleteRows_(ss, dh, [ri + 2], ma, 0);
    return { ma: ma, xoa: true };
  } finally { lock.releaseLock(); }
}

/**
 * Xoá các dòng của đơn ma trong tab t, xong phải còn đúng `con` dòng.
 * Dòng đang bị bộ lọc ẩn thì sh.deleteRow() KHÔNG xoá và cũng không báo lỗi -> xoá qua Sheets API, đếm lại, còn sót thì xoá trắng dòng.
 * Mỗi đường (API / SpreadsheetApp) tự đọc lại bằng chính nó: đọc chéo có thể gặp dữ liệu cũ rồi xoá trắng nhầm đơn khác.
 */
function deleteRows_(ss, t, rows, ma, con) {
  if (!rows.length) return;
  rows = rows.slice().sort(function (a, b) { return b - a; });   // từ dưới lên để không lệch dòng
  SpreadsheetApp.flush();
  const id = ss.getId(), ten = t.sh.getName(), cot = t.col['Mã đơn'];
  const sot = function (v) {   // số dòng còn mang mã này, ngoài `con` dòng được giữ
    const out = [];
    v.forEach(function (r, i) { if (String(r[cot] === undefined ? '' : r[cot]).trim() === ma) out.push(i + 1); });
    return out.slice(con);
  };
  let api = false;
  try {
    const gid = t.sh.getSheetId();
    Sheets.Spreadsheets.batchUpdate({ requests: rows.map(function (n) {
      return { deleteDimension: { range: { sheetId: gid, dimension: 'ROWS', startIndex: n - 1, endIndex: n } } };
    }) }, id);
    api = true;
  } catch (e) { console.warn('Xoá qua Sheets API không được: ' + e.message); }

  const doc = api ? function () { return Sheets.Spreadsheets.Values.get(id, ten).values || []; } : function () { return t.sh.getDataRange().getValues(); };
  if (!api) { rows.forEach(function (n) { t.sh.deleteRow(n); }); SpreadsheetApp.flush(); }
  const con_ = sot(doc());
  if (!con_.length) return;
  if (api) Sheets.Spreadsheets.Values.batchClear({ ranges: con_.map(function (n) { return ten + '!' + n + ':' + n; }) }, id);
  else { con_.forEach(function (n) { t.sh.getRange(n, 1, 1, t.headers.length).setValues([t.headers.map(function () { return ''; })]); }); SpreadsheetApp.flush(); }
  if (sot(doc()).length) throw new Error('Chưa xóa được dòng của đơn ' + ma + ' trên Sheet, tắt bộ lọc rồi thử lại');
}

// Thêm cột tuỳ chọn vào cuối tab nếu Sheet chưa có
function optCol_(t, h) {
  if (t.col[h] !== undefined) return;
  const n = t.headers.length + 1;
  if (n > t.sh.getMaxColumns()) t.sh.insertColumnsAfter(t.sh.getMaxColumns(), 1);
  t.sh.getRange(1, n).setValue(h).setFontWeight('bold');
  t.headers.push(h); t.col[h] = n - 1;
}

/**
 * Tính lại 1 khách từ DonHang (số đơn, chi tiêu, đơn gần nhất, hạng, điểm). dh.rows phải là dữ liệu sau khi sửa.
 * r = dòng đơn vừa sửa: khách chưa có thì tạo mới; tên / địa chỉ trong hồ sơ còn giống đơn cũ thì sửa theo. Trả về Mã KH.
 */
function syncCustomer_(kh, hangs, dh, sdt, r, cu) {
  if (!sdt) return '';
  const k = kh.col, c = dh.col, a = { n: 0, s: 0, last: null };
  dh.rows.forEach(function (x) {
    if (normPhone_(x[c['SĐT']]) !== sdt || !String(x[c['Mã đơn']]).trim() || String(x[c['Trạng thái']]).trim() === 'Đã hủy') return;
    a.n++; a.s += (Number(x[c['Tổng']]) || 0) - (Number(x[c['Phí ship']]) || 0);
    const d = x[c['Ngày tạo']];
    if (d instanceof Date && (!a.last || d > a.last)) a.last = d;
  });
  const loy = loyaltyMap_(dh, new Date(), sdt)[sdt] || { s: 0, p: 0 };
  const v = { 'Số đơn': a.n, 'Tổng chi tiêu': a.s, 'Hạng': tierOf_(hangs, loy.s).name, 'Điểm': loy.p };
  v['Đơn gần nhất'] = a.last || '';
  const i = kh.rows.findIndex(function (x) { return normPhone_(x[k['SĐT']]) === sdt; });
  const ten = r ? String(r[c['Tên KH']]).trim() : '', dc = r ? String(r[c['Địa chỉ giao']]).trim() : '';
  if (i < 0) {
    if (!r) return '';
    v['Mã KH'] = nextKhId_(kh); v['Tên KH'] = ten; v['SĐT'] = sdt; v['Địa chỉ'] = dc; v['Ngày tạo'] = new Date();
    v['Kênh'] = c['Kênh'] === undefined ? '' : String(r[c['Kênh']]);
    append_(kh, [toRow_(kh, v)]);
    return v['Mã KH'];
  }
  const x = kh.rows[i], hs = function (h) { return String(x[k[h]]).trim(); };
  if (ten && ten !== hs('Tên KH') && (!hs('Tên KH') || hs('Tên KH') === cu.ten.trim())) v['Tên KH'] = ten;
  if (dc && dc !== hs('Địa chỉ') && (!hs('Địa chỉ') || hs('Địa chỉ') === cu.dc.trim())) v['Địa chỉ'] = dc;
  Object.keys(v).forEach(function (h) { if (k[h] !== undefined) kh.sh.getRange(i + 2, k[h] + 1).setValue(cell_(v[h])); });
  return hs('Mã KH');
}
