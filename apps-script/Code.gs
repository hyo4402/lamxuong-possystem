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
  SP: ['Nhóm SP', 'Màu / Mẫu', 'Size / Quy cách'],
  DH: ['Kênh', 'Giảm KM', 'Khuyến mãi', 'Hạng', 'Giảm hạng', 'Điểm dùng', 'Giảm điểm', 'Điểm cộng', 'Cần cọc'],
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
  km.sh.getRange(1, km.col['Nhóm SP'] + 1).setNote('Gõ đúng tên ở cột "Nhóm SP" bên tab SanPham. Mua đủ "Số lượng" (mix màu/size tuỳ ý) thì tự tính "Giá combo".');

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
    if (!(qty >= 2) || !(price >= 0) || !gkey_(r[c['Nhóm SP']])) return;
    out.push({ name: name, g: gkey_(r[c['Nhóm SP']]), qty: qty, price: price });
  });
  return out;
}

/**
 * Tính combo. lines = [{g, price, qty}], promos = promos_().
 * Mỗi nhóm: gom combo nhiều món trước (4 rồi 2), lấy món giá cao trước. Trả {total, applied:[{name,n,disc}]}
 * (Popup.html có bản giống hệt để hiện tổng tiền trước khi lưu — sửa thì sửa cả 2.)
 */
function comboCalc_(lines, promos) {
  const res = { total: 0, paid: 0, applied: [] };
  const groups = {};
  promos.forEach(function (p) { (groups[p.g] = groups[p.g] || []).push(p); });
  Object.keys(groups).forEach(function (g) {
    const units = [];
    lines.forEach(function (l) { if (l.g === g) for (let i = 0; i < l.qty; i++) units.push(l.price); });
    units.sort(function (a, b) { return b - a; });
    groups[g].slice().sort(function (a, b) { return b.qty - a.qty; }).forEach(function (p) {
      let n = 0, disc = 0;
      while (units.length >= p.qty) {
        const take = units.splice(0, p.qty);
        const sum = take.reduce(function (s, x) { return s + x; }, 0);
        if (sum <= p.price) { units.unshift.apply(units, take); break; }
        disc += sum - p.price; n++;
      }
      if (n) { res.applied.push({ name: p.name, n: n, disc: disc }); res.total += disc; res.paid += n * p.price; }
    });
  });
  return res;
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
function table_(ss, key) {
  const sh = ss.getSheetByName(TAB[key]);
  if (!sh) throw new Error('Thiếu tab "' + TAB[key] + '". Chạy menu 🧾 Đơn hàng > Thiết lập.');
  const lastCol = Math.max(sh.getLastColumn(), 1);
  const lastRow = sh.getLastRow();
  const values = lastRow ? sh.getRange(1, 1, lastRow, lastCol).getValues() : [[]];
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
  const sh = t.sh;
  const start = sh.getLastRow() + 1;
  const need = start + rows.length - 1 - sh.getMaxRows();
  if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need + 50);
  sh.getRange(start, 1, rows.length, rows[0].length).setValues(cells_(rows));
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
  if (!sh || sh.getLastRow() < 2) return c;
  sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) {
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

/** Trả ảnh dạng base64 (dùng cho bill & khi link thumbnail không hiển thị được) */
function getImageData(ref) {
  if (!ref) return '';
  const cache = CacheService.getScriptCache();
  const key = 'img2_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, ref));
  const hit = cache.get(key);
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
      group: group, color: color, size: size,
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

    // ---- Sản phẩm
    const sp = table_(ss, 'SP'), sc = sp.col;
    const idx = {};
    sp.rows.forEach(function (r, i) { const s = String(r[sc['SKU']]).trim(); if (s) idx[s] = i; });
    const trackStock = isTrue_(cfg.tru_ton_kho);
    let stockTouched = false;
    let tamtinh = 0;
    const lines = [];

    p.items.forEach(function (it) {
      const i = idx[String(it.sku).trim()];
      if (i === undefined) throw new Error('Không tìm thấy SKU ' + it.sku);
      const r = sp.rows[i];
      const qty = Math.floor(Number(it.qty));
      if (!(qty > 0)) throw new Error('Số lượng không hợp lệ: ' + it.sku);
      const price = (it.price === '' || it.price == null) ? (Number(r[sc['Giá bán']]) || 0) : Math.round(Number(it.price));
      if (!(price >= 0)) throw new Error('Giá không hợp lệ: ' + it.sku);
      const amount = price * qty;
      tamtinh += amount;
      lines.push({
        sku: String(r[sc['SKU']]).trim(), name: spName_(sp, r), qty: qty, price: price,
        amount: amount, note: String(it.note || '').trim(), ref: imgRef_(r[sc['Ảnh']]),
        g: sc['Nhóm SP'] === undefined ? '' : gkey_(r[sc['Nhóm SP']])
      });
      if (trackStock && r[sc['Tồn kho']] !== '') {
        r[sc['Tồn kho']] = (Number(r[sc['Tồn kho']]) || 0) - qty;
        stockTouched = true;
      }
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
    const ct = table_(ss, 'CT');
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
    const sku = String(x[k['SKU']]).trim();
    return {
      sku: sku, name: String(x[k['Tên SP']]), qty: Number(x[k['SL']]) || 0, price: Number(x[k['Đơn giá']]) || 0,
      amount: Number(x[k['Thành tiền']]) || 0, note: String(x[k['Ghi chú dòng']] || ''), ref: imgBySku[sku] || ''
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
  const html = HtmlService.createHtmlOutputFromFile('LichGiao').setWidth(1000).setHeight(560);
  SpreadsheetApp.getUi().showModalDialog(html, 'Lịch giao hàng');
}

/** Các đơn có ngày hẹn giao (bỏ đơn đã huỷ), cho màn hình lịch. */
function getSchedule() {
  const ss = ss_(), dh = table_(ss, 'DH'), c = dh.col;
  const val = (r, k) => (c[k] === undefined ? '' : r[c[k]]);
  const out = [];
  dh.rows.forEach(function (r) {
    const hen = val(r, 'Ngày hẹn giao'), st = String(val(r, 'Trạng thái') || '').trim();
    if (!(hen instanceof Date) || st === 'Đã hủy' || !String(val(r, 'Mã đơn')).trim()) return;
    out.push({
      ma: String(val(r, 'Mã đơn')).trim(), hen: Utilities.formatDate(hen, TZ, 'yyyy-MM-dd'), st: st || 'Chờ xác nhận',
      ten: String(val(r, 'Tên KH') || ''), sdt: normPhone_(val(r, 'SĐT')), dc: String(val(r, 'Địa chỉ giao') || ''),
      sp: String(val(r, 'Sản phẩm') || ''), tong: Number(val(r, 'Tổng')) || 0, conlai: Number(val(r, 'Còn lại')) || 0,
      tt: String(val(r, 'Thanh toán') || ''), kenh: String(val(r, 'Kênh') || ''), note: String(val(r, 'Ghi chú') || '')
    });
  });
  return out;
}

/** Mọi đơn (kể cả đã hủy / chưa hẹn ngày) kèm danh sách món, mới nhất trước. Cho màn Đơn hàng trong app. */
function getOrders(pin) {
  guard_(pin);
  const ss = ss_(), dh = table_(ss, 'DH'), c = dh.col, ct = table_(ss, 'CT'), k = ct.col;
  const lines = {};
  ct.rows.forEach(function (r) {
    const id = String(r[k['Mã đơn']]).trim();
    if (!id) return;
    const d = r[k['Ngày']];
    (lines[id] = lines[id] || []).push({ t: d instanceof Date ? d.getTime() : 0, n: String(r[k['Tên SP']] || r[k['SKU']] || ''),
      q: Number(r[k['SL']]) || 0, p: Number(r[k['Đơn giá']]) || 0, a: Number(r[k['Thành tiền']]) || 0, g: String(r[k['Ghi chú dòng']] || '') });
  });
  const val = function (r, h) { return c[h] === undefined || r[c[h]] == null ? '' : r[c[h]]; };
  const day = function (v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : ''; };
  const out = [];
  dh.rows.forEach(function (r) {
    const ma = String(val(r, 'Mã đơn')).trim();
    if (!ma) return;
    const tao = val(r, 'Ngày tạo'), m = ma.match(/^DH(\d\d)(\d\d)(\d\d)/);
    const num = function (h) { return Number(val(r, h)) || 0; };
    out.push({
      ma: ma, ngay: day(tao) || (m ? '20' + m[1] + '-' + m[2] + '-' + m[3] : ''),   // ô Ngày tạo trống thì lấy ngày trong mã đơn
      gio: tao instanceof Date ? Utilities.formatDate(tao, TZ, 'HH:mm') : '', hen: day(val(r, 'Ngày hẹn giao')),
      st: String(val(r, 'Trạng thái')).trim() || TRANG_THAI[0], ttt: String(val(r, 'Trạng thái thanh toán')).trim(),
      ten: String(val(r, 'Tên KH')), sdt: normPhone_(val(r, 'SĐT')), dc: String(val(r, 'Địa chỉ giao')), kenh: String(val(r, 'Kênh')),
      tt: String(val(r, 'Thanh toán')), note: String(val(r, 'Ghi chú')),
      giam: num('Giảm giá'), ship: num('Phí ship'), tong: num('Tổng'), coc: num('Đã cọc'), conlai: num('Còn lại'),
      items: orderLines_(lines[ma] || [], num('Tạm tính'))
    });
  });
  return out.sort(function (a, b) { return b.ngay.localeCompare(a.ngay) || b.ma.localeCompare(a.ma); });
}

/** Mã đơn từng bị dùng lại thì ChiTietDon có dòng của cả 2 đơn: chỉ lấy lần ghi sau cùng, nếu lần đó mới khớp Tạm tính. */
function orderLines_(ls, tam) {
  const sum = function (a) { return a.reduce(function (s, l) { return s + l.a; }, 0); };
  if (sum(ls) !== tam) {
    const last = Math.max.apply(null, ls.map(function (l) { return l.t; }).concat(0));
    const only = ls.filter(function (l) { return l.t === last; });
    if (sum(only) === tam) ls = only;
  }
  return ls.map(function (l) { return { n: l.n, q: l.q, p: l.p, a: l.a, g: l.g }; });
}
