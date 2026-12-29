# Lãm Xưởng POS — hướng dẫn cho Claude Code

POS cho shop vải handmade **Lãm Xưởng**. Dữ liệu nằm trong một **Google Sheet**, phần máy chủ chạy bằng **Apps Script** gắn với Sheet đó, còn giao diện nhân viên đặt trên **GitHub Pages**. Người dùng nói tiếng Việt, nên mọi chữ hiện ra giao diện đều viết bằng tiếng Việt.

## Kiến trúc

```
Nhân viên (điện thoại / laptop)
  ├─ GitHub Pages: index.html (tạo đơn) · lich.html (lịch giao) · baocao.html (dashboard chủ shop)
  │     └─ bridge.js giả lập google.script.run → POST {fn, args, pin} (text/plain, không preflight)
  │           → Apps Script Web App /exec (doPost trong apps-script/Api.gs)
  ├─ Trong Google Sheet: menu 🧾 Đơn hàng → Popup.html (tạo đơn), LichGiao.html (lịch), Dashboardreport.html
  └─ Chrome extension (integrations/chrome-extension): mở index.html ở side panel cạnh khung chat FB/IG,
        chuột phải "Đưa vào đơn" → postMessage {type:'lx-fill', field, value} vào iframe POS

SePay (biến động số dư VietinBank) → n8n (integrations/n8n) → Api.gs sepayIn_ → cập nhật DonHang + ghi tab ThanhToan
```

- **Link API (/exec)** nằm trong `config.js` (`API_URL`) và trong workflow n8n. Một deployment duy nhất, ID bắt đầu `AKfycbyErEt7…`, cấu hình "Thực thi: Tôi, Ai có quyền: Bất kỳ ai". Cập nhật code thì **sửa deployment này → Phiên bản mới**, không tạo deployment mới, vì làm vậy sẽ đổi link.
- **Script ID:** `1nc0DbHJgxAYAaX33Py-ZYPvOOZfrUwFmcICbXjYGtpHreLFlkmX63N_o`
- **Spreadsheet ID:** không ghi ở đây vì repo công khai. Xem trên thanh địa chỉ khi mở Sheet.
- **Múi giờ:** Sheet và script đều là `Asia/Ho_Chi_Minh` (hằng `TZ`). Ngày hẹn giao phải tạo bằng `Utilities.parseDate(..., TZ, 'yyyy-MM-dd')`, **không dùng** `new Date(y,m,d)`. Bản cũ dùng cách này và bị lệch 1 ngày. **Ghi ngày vào Sheet phải qua `cell_()`** (đổi Date thành số): khi `DonHang` đang bật bộ lọc, ô ghi bằng Date bị trống còn ô số vẫn lưu được. Đã tái hiện trên Sheet nháp. Đối chiếu lịch sử phiên bản ngày 23–25/12/2026: đơn lưu lúc bật lọc thì mất ngày, lúc tắt lọc thì đủ. Nghi vấn cũ về `setSpreadsheetTimeZone` là sai. **Xóa dòng phải qua `deleteRows_()`**: `sh.deleteRow()` âm thầm không làm gì nếu dòng đang bị bộ lọc ẩn (đã tái hiện 26/12/2026).

## Cấu trúc thư mục

| Đường dẫn | Vai trò |
|---|---|
| `index.html` | Trang tạo đơn trên GitHub. Sinh ra từ `apps-script/Popup.html` (xem "Đồng bộ Popup → index") |
| `lich.html` | Lịch giao hàng trên GitHub, xem được trên điện thoại |
| `don.html` | Màn Đơn hàng trong app: lọc theo ngày đặt / hẹn giao / trạng thái, bấm vào đơn xem chi tiết, đổi trạng thái bằng một chạm, "Sửa đơn" để sửa món, tiền, ngày hẹn, ghi chú, khách. có nút Xóa đơn (hỏi lại 1 lần). Gọi `getOrders`, `updateOrder`, `deleteOrder` |
| `baocao.html` | Dashboard chủ shop trên GitHub, dùng PIN `ma_pin_chu` |
| `bridge.js`, `config.js` | Cầu nối gọi API và link API |
| `app.js`, `app.css`, `sw.js`, `manifest.webmanifest`, `icons/` | App màn hình chính (PWA): thanh tab, mở khi mạng yếu. Chỉ hiện khi mở từ icon. `app.js` còn có `LXQ`: hàng chờ sửa đơn (localStorage `sync_q`), màn hình đổi ngay rồi gửi `updateOrder` ngầm, tự gửi lại khi mất mạng / chuyển trang, báo qua sự kiện `lx-sync`. Thêm file giao diện mới thì thêm vào `SHELL` và tăng `CACHE` trong `sw.js` |
| `apps-script/*.gs, *.html` | Mã nguồn Apps Script. Khớp bản đang chạy (phiên bản 30, ngày 28/12/2026) |
| `integrations/n8n/sepay-to-sheet.json` | Workflow v3: Webhook → HTTP gọi Apps Script → trả `{success:true}`. `<SEPAY_KEY>` và `<WEBHOOK_PATH>` là chỗ trống, điền trong n8n, không commit |
| `integrations/chrome-extension/` | Extension MV3 (side panel + menu chuột phải) |

### App chính (`moi/`)

Từ 28/12/2026 đây là app chính. `index.html`, `lich.html`, `don.html`, `baocao.html` ở gốc là giao diện cũ, mở thẳng thì tự chuyển sang `moi/#/…`; chỉ còn chạy trong khung của tiện ích Chrome (nó đọc các ô `#sdt`, `#cart`… của `index.html`) hoặc khi mở kèm `?cu`. Quay lại app cũ: bỏ đoạn script đầu 4 file đó rồi tăng `CACHE` ở `sw.js`. Một trang duy nhất, chuyển màn bằng `#/…`. `loi.js` = dữ liệu + tính tiền (phải khớp `Code.gs`), `man.js` = các màn, `bill.js` = bill + QR, `baocao.js` = báo cáo, `chay.js` = nút bấm + khởi động, `kieu.css`, `sw.js` riêng (sửa file nào thì tăng `moi-v…`). Dùng chung `config.js`, `bridge.js`, máy chủ, PIN và `orders_cache` / `pos_cache` / `sync_q` với app cũ; đơn nháp lưu riêng ở `moi_draft`.
- Chiều cao khung app do `fit()` đo từ `visualViewport`, **đừng dùng `100dvh`** trên điện thoại: máy Samsung của chủ shop bị đẩy nút Lưu ra ngoài màn hình (28/12/2026). Menu dưới hiện ở mọi màn.
- Từ 960px (`WIDE`/`rong()` trong `man.js`, khớp `@media` trong `kieu.css`) là bố cục máy tính: menu bên trái, `pBan()` đặt sản phẩm và đơn cạnh nhau (các màn tao-don, gio, them-mon, sua-don dùng chung), lịch có tên khách trong ô ngày. Trong `pBan()` có 2 thẻ `main`, `$('main')` là danh sách sản phẩm.
- Đơn hàng có 2 kiểu xem Thẻ / Bảng (`moi_ov`, mặc định Bảng trên máy tính). Bảng (`COLS`, `table()`) theo thứ tự cột và màu trạng thái của tab `DonHang`; sửa ngay trong ô qua `push()`; món, tiền, SĐT chỉ sửa ở màn Sửa đơn vì phải tính lại.
- Ô ngày: máy tính (`CHUOT`) dùng ô chữ `.ngay` + lịch riêng trong khung nổi `#noi` (dd/mm/yyyy, tiếng Việt) vì lịch của Chrome theo ngôn ngữ trình duyệt; giá trị đọc qua `docNgay()`. Điện thoại vẫn `type=date`. Bộ lọc và báo cáo dùng 1 ô `oKhoang()` cho cả 1 ngày lẫn khoảng ngày, trên mọi máy.
- Vẽ lại màn/tấm trượt phải qua `ve()` / `sheet(…, id)`: giữ ảnh cũ và không chạy lại hiệu ứng trượt.
- Ảnh sản phẩm lấy từ `lh3…=w300-rj-l80` (`nhe()` trong `man.js`, `photo()` trong `sw.js`). **Phải có `-rj`**: ảnh gốc là PNG, để mặc định hay `-rw` thì mỗi tấm nặng 100-210KB thay vì ~22KB.
- Báo cáo tính ngay trên máy (`tinhBC()`) nên bấm là hiện; `getDashboard` hỏi ngầm khi đơn thay đổi rồi thay số vào. `moi/tinhbc.js` **tự sinh từ `Report.gs`**: sửa phần tính ở đó thì chạy `node tools/tinhbc.js`.
- Đơn mới trong `moi/` **luôn yêu cầu cọc**, chọn sẵn 50% (chủ shop chốt 29/12/2026): không có nút Không cọc / Đã nhận. Cọc tiền mặt ghi sau khi lưu, ở "Ghi nhận khách trả tiền".
- Màu trong nút chọn chỉ là chữ từ cột Màu / Mẫu, không vẽ chấm màu. Ảnh của màu chỉ dùng khi màu đó có ảnh riêng (`ownImg`).
- `comboCalc`, `loyaltyCalc`, `readQuick`, QR có bản sao trong `moi/`: sửa ở app cũ hay `Code.gs` thì sửa cả đây.

### Các file trong apps-script

- `Code.gs`: hằng số, setup, mở Sheet, nghiệp vụ tạo đơn `createOrder`, bill, loyalty, combo, `getSchedule`, `getOrders`, `updateOrder` (sửa đơn: chỉ gửi ô cần đổi; đổi món thì tính lại combo / hạng / điểm, chỉnh kho theo phần chênh và cập nhật hồ sơ khách), `deleteOrder` (xóa hẳn đơn ở `DonHang` + `ChiTietDon`, hoàn kho; mã lớn nhất đã xóa nhớ ở Script Property `MA_XOA` để không cấp lại).
- `Api.gs`: `doPost`, bảng lệnh `API_FNS`, PIN và khoá chống dò sai, chống tạo trùng đơn qua `rid`, `sepayIn_`.
- `Report.gs`: báo cáo kinh doanh và chân dung khách, ghi vào tab `BaoCao` / `_bc_data`.
- `Dashboard.gs` + `Dashboardreport.html`: trang dashboard (`?page=baocao`, PIN chủ shop).
- `Popup.html`: giao diện tạo đơn (chọn biến thể, combo, cọc, QR, bill).
- `LichGiao.html`: lịch giao trong Sheet, dạng hộp thoại. **Không sửa tay**: sửa `lich.html` rồi chạy `node tools/lichgiao.js` để dựng lại.

## Dữ liệu (các tab trong Sheet)

Code luôn đọc cột **theo tên tiêu đề**, không theo vị trí (xem `table_`, `toRow_`). Được đổi thứ tự cột, **không được đổi tên tiêu đề**.

| Tab | Cột chính |
|---|---|
| `SanPham` | SKU, Tên SP, Danh mục, Giá bán, Tồn kho, Ngừng bán, Ảnh, Mô tả. Cột thêm: Nhóm SP, Màu / Mẫu, Size / Quy cách. Các dòng cùng Nhóm SP gộp thành 1 thẻ có bộ chọn biến thể. **Combo món 1..3** (điền Nhóm SP của từng món) = sản phẩm combo, xem mục dưới |
| `KhachHang` | Mã KH, Tên KH, SĐT, Địa chỉ, Kênh (kênh đầu tiên), Ngày tạo, Số đơn, Tổng chi tiêu (**không gồm ship**), Đơn gần nhất, Ghi chú, Hạng, Điểm |
| `DonHang` | Mã đơn (`DHyyMMdd-NNN`), Ngày tạo, Mã KH, Tên KH, SĐT, Địa chỉ giao, Sản phẩm, Tạm tính, Giảm giá, Phí ship, Tổng, Đã cọc, Còn lại, Thanh toán, **Trạng thái**, **Ngày hẹn giao**, Ghi chú, Link bill, Kênh, Giảm KM, Khuyến mãi, Hạng, Giảm hạng, Điểm dùng, Giảm điểm, Điểm cộng, Cần cọc, **Trạng thái thanh toán**, Đã hoàn kho (TRUE = hủy trong app, hàng đã cộng lại kho; cột tự thêm ở lần hủy đầu tiên) |
| `ChiTietDon` | Mã đơn, Ngày, SKU, Tên SP, SL, Đơn giá, Thành tiền, Ghi chú dòng |
| `KhuyenMai` | Tên KM, Loại (`Combo (tự áp)`), Nhóm SP (gõ `A + B` = combo ghép nhóm, mỗi nhóm 1 món), Số lượng, Giá combo, Bật, Ghi chú |
| `HangThanhVien` | Hạng, Chi tiêu 12 tháng từ, Giảm %, Giảm tối đa trên hàng combo %, Ghi chú |
| `CauHinh` | Khoá / giá trị, xem `CONFIG_DEFAULT`. Có `ma_pin` (nhân viên), `ma_pin_chu` (chủ), thông tin ngân hàng, cấu hình loyalty |
| `ThanhToan` | Sổ thu từ SePay: Thời gian, Mã GD SePay (dùng để chống trùng), Mã đơn, Số tiền, Nội dung CK, Ngân hàng, Kết quả |

**Sản phẩm combo:** tạo đơn thì chọn màu từng món, đơn và bill chỉ 1 dòng `Combo … (Túi pouch Hồng, Ví vải mini Nâu sao)`, giá = Giá bán của dòng combo. Món đã chọn nằm trong cột SKU của `ChiTietDon`: `COMBO - TUIVI [TUI01-XS-HONG + VI01-NS]` (`comboSku_`, `comboParts_`, `comboName_`). Kho trừ / hoàn ở từng món (`addQty_`), không đụng Tồn kho của dòng combo. Báo cáo gộp mọi cách phối màu về 1 combo (`rpCombo_`). Khác với combo tự áp ở tab `KhuyenMai` (chọn lẻ từng món, app tự giảm giá), hai kiểu không giảm chồng nhau.

Hai cột trạng thái tách riêng, **không gộp**:
- **Trạng thái** (tiến độ đơn): Chờ xác nhận → Đang may → Sẵn sàng giao → Đã giao / Đã hủy. Lịch giao đọc cột này.
- **Trạng thái thanh toán**: Chưa thanh toán / Đã cọc / Đã thanh toán. Cột này do SePay cập nhật.

Thứ tự tính tiền trong `createOrder`: tạm tính → combo → giảm theo hạng → trừ điểm → giảm tay → + ship.

## Thanh toán QR và SePay

- QR là chuẩn VietQR (EMVCo), POS tự dựng. Nội dung chuyển khoản là `SEVQR DH261207003` hoặc `SEVQR Coc DH…`. **Bắt buộc có `SEVQR`**, thiếu thì SePay không nhận giao dịch của tài khoản VietinBank này.
- `sepayIn_` dùng regex `/DH(\d{6})(\d{3})/` để tìm mã đơn trong nội dung (đã bỏ ký tự đặc biệt). Hàm này cộng tiền vào "Đã cọc", tính lại "Còn lại", đặt "Trạng thái thanh toán", rồi ghi tab ThanhToan, gồm cả cảnh báo THIẾU CỌC / DƯ. Mã GD SePay trùng thì bỏ qua.
- Khoá giữa n8n và Apps Script nằm trong Script Properties `SEPAY_KEY`. **Không commit khoá này.**
- Màn tạo đơn mặc định chọn chế độ cọc **"Yêu cầu cọc"** (`COC_MODE = 'req'`). Chế độ "Đã nhận" chỉ dùng khi khách đưa tiền mặt, nếu không tiền sẽ bị cộng 2 lần.
- n8n bản v3 **không đọc nội dung trả lời** của Apps Script. Lý do: n8n theo redirect 302 của Apps Script thì trả về object stream thay vì JSON, nên bước kiểm tra cũ luôn đi nhánh false và trả 500 cho SePay.

## Bảo mật

- Mọi lệnh API đều kiểm tra PIN: `guard_(pin)` cho nhân viên, `guardOwner_` cho dashboard. Nhập sai 10 lần trong 10 phút thì API bị khoá 10 phút (`apiGate_`, `apiFail_`).
- `getImageData` qua API chỉ trả ảnh có trong SanPham hoặc logo.
- PIN và các khoá **không nằm trong code**. Khoá ở Sheet `CauHinh` hoặc Script Properties.
- **Nhập nhanh** (`index.html` → `parseKhach_` trong `Api.gs`): máy tự tách trước (`readQuick`), rồi AI của deploy.com đọc lại. Khoá ở Script Properties `DEPLOY_API_KEY`, **không commit**. Chưa có khoá hoặc AI lỗi thì vẫn dùng kết quả máy tự tách. `Popup.html` chưa có tính năng này.

## Đồng bộ Popup → index

`index.html` = `apps-script/Popup.html` với các thay đổi sau:
- Bỏ `<base target="_top">`.
- Gán cứng `BOOT = { mode: 'pos', web: true }` và `INIT = { needPin: true }`.
- Thêm `<script src="config.js">` và `<script src="bridge.js">`.
- Thêm: bộ nghe `postMessage` cho extension, nút "Lịch giao" trong ô tìm kiếm, cách tải ảnh / PDF cho điện thoại (`IS_MOBILE`, `IN_APP`, `shareFile`, `showImage`).

Hai file đang **lệch nhau một chút**. Khi sửa tính năng dùng chung thì sửa cả hai, hoặc làm TODO #4.

## Triển khai

- **GitHub Pages:** push lên `main` là có hiệu lực sau khoảng 1–2 phút. Repo: `hyo4402/lamxuong-possystem`.
- **Apps Script:** dán code vào trình chỉnh sửa (hoặc dùng `clasp push` với Script ID ở trên), rồi vào **Triển khai → Quản lý tùy chọn triển khai → ✏️ → Phiên bản mới → Triển khai**. Hiện đang là phiên bản 30.
- Kiểm tra API trực tiếp từ trình duyệt bằng lệnh sau (cần PIN):
  `fetch(API_URL,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({fn,args,pin})})`

## Các việc còn lại (theo thứ tự)

1. **Dọn sau lần triển khai 25/12/2026:** khoá quyền chia sẻ Sheet và đổi PIN; (đã vá Ngày tạo 7 đơn); thử app trên iPhone thật.
2. **Báo tiền vào cho chủ shop qua Telegram/Zalo:** thêm một bước sau HTTP trong n8n, đọc `transferAmount` và mã đơn từ payload SePay.
3. **Danh sách đơn "chờ cọc quá 24h"** (Trạng thái thanh toán = Chưa thanh toán và Ngày tạo cách đây hơn 24 giờ), hiện trên lịch kèm mẫu tin nhắn nhắc khách.
4. Gộp `Popup.html` và `index.html` về một nguồn, dựng tự động bằng một script build, để khỏi lệch nhau.
5. Bill khi xem lại hiện dấu "ĐÃ THANH TOÁN" / "ĐÃ CỌC".
6. Chưa làm: kết nối SPX/GHN, lãi gộp theo giá vốn.

## Quy ước khi sửa

- Giao diện tiếng Việt, văn ngắn. Màu chủ đạo `--accent: #2f5d50`, font Be Vietnam Pro.
- Nguồn lực mỏng, chỉ một người bảo trì, nên ưu tiên giải pháp đơn giản, không thêm dịch vụ trả phí.
- Tốc độ: mỗi lượt gọi Sheet mất 0,1–0,3 giây bất kể ít hay nhiều dòng, nên giảm **số lượt gọi** (đọc cả tab bằng `getDataRange`), đừng đọc tab không cần, và đọc hết rồi mới ghi. `preload_(ss, [...])` đọc nhiều tab bằng 1 lượt `batchGet` (dịch vụ nâng cao **Google Sheets API**, bật ở mục Dịch vụ, tên `Sheets`, đừng gỡ); lỗi thì `table_` tự đọc từng tab. Chỉ gọi trước khi ghi. Thêm cột ngày mới vào Sheet thì thêm tên vào `COT_NGAY`. Đo 26/12/2026 trên bản sao Sheet: `createOrder` 4,9 → 1,5 giây.
- Không đổi tên tiêu đề cột hoặc tên tab đang có, vì Sheet đang có dữ liệu thật.
- Trước khi sửa logic tính tiền hoặc ngày tháng, chạy thử bằng một hàm `zz…` tạm trong Apps Script, xong thì xoá hàm đó.
