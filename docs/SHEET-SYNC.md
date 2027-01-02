# Đồng bộ Web ↔ Google Sheets: hiện trạng và việc còn lại

Cập nhật: 08:00 ngày 2/1/2027. Ai sửa phần này (người hoặc AI) thì cập nhật luôn file này.

## Nguyên tắc

**Web là bản chuẩn.** Trên Sheets có ai sửa khác web thì script tự trả bảng về như web. Không làm chiều ngược lại (sửa Sheets để đổi web), trừ khi chủ dự án yêu cầu.

| Dữ liệu | Sửa ở đâu | Bên kia nhận thế nào |
|---|---|---|
| Chi phí | Web, `#chi-phi` | Tab `BUDGET 2`, tự ghi |
| Lộ trình 12, 13, 14/1 | Web, `#lo-trinh` | Tab `LỘ TRÌNH CHI TIẾT (DỌC)` và `(NGANG)`, tự ghi |
| `TIMELINE`, `TIMELINE 2`, `BUDGET` | Google Sheets | Web `#timeline`, chỉ xem, tự tải lại |

`TIMELINE 2` là khung giờ chung do nhóm tự viết, web không có dữ liệu tương ứng nên script **không bao giờ** sửa tab này.

## Cách hoạt động

```text
Web đổi  -> Supabase kv -> webhook "sync-budget" -> Apps Script doPost() -> ghi 3 tab
Sửa tay  -> trigger onChange -> coNguoiSua() -> so dấu vân tay -> lệch thì trả về như web
Mỗi giờ  -> trigger tuDong() -> kiểm tra lại (dự phòng)
Script xong việc -> ghi kv "cfg:sheetSync" -> web hiện trạng thái và tải lại bảng đang xem
Nút "Kiểm tra & đồng bộ" trên web -> ghi kv "cfg:sheetPing" -> webhook -> script kiểm tra cả 3 tab
```

- Độ trễ đo thực tế: khoảng 10 giây cho mỗi chiều.
- `cfg:sheetSync` = `{at, ok, loi, sua: {at, tab}}`. Chỉ script ghi mục này.
- Dấu vân tay gồm giá trị, công thức, màu nền, chữ đậm và ô gộp. Lưu trong Script Properties, khoá `DAU <tên tab>`.
- `_GOC BUDGET 2` là tab ẩn, bản sao sau lần ghi gần nhất, dùng để khôi phục khi có người sửa hoặc xoá cột. **Không xoá, không đổi tên.**
- 3 tab tự ghi và tab ẩn đều đã khoá: chỉ chủ file và tài khoản chạy script sửa được. Gỡ quyền của tài khoản chạy script thì đồng bộ hỏng.

## File liên quan

| File | Nội dung |
|---|---|
| `apps-script/sync-sheet.gs` | Bản gốc của script. Google **không** tự lấy từ GitHub, sửa xong phải dán tay |
| `web/app.js` | `renderSheetSync`, `pingSheetSync`, `reloadSheetIfStale`, `loadPrivateSheet(force, keepView)` |
| `web/store.js` | `cfg:sheetSync` phát sự kiện `dl:sheetsync`, không vẽ lại cả trang |
| `web/index.html`, `web/styles.css` | Khung `#ps-sync` trong tab Timeline |
| `web/api/sheet.js` | Đọc Sheets dạng chỉ xem, bỏ qua tab ẩn |

## Sửa script thì làm thế nào

1. Sửa `apps-script/sync-sheet.gs` và commit.
2. Mở Google Sheet > Extensions > Apps Script, dán đè toàn bộ `Code.gs`, Ctrl+S.
3. Deploy > **Manage deployments** > bút chì > Version: **New version** > Deploy. Đừng bấm New deployment, vì link sẽ đổi và webhook hỏng.
4. Trên Sheets: menu Đồng bộ web > Đồng bộ ngay. Tải lại trang rồi chờ khoảng 15 giây cho menu hiện ra.

Bản đang chạy: **Version 6** (2/1/2027), trùng với file trong repo.

**Bí mật, không đưa vào repo:** link Google Sheet, link webhook có `?k=`, mã nhóm, `.env`. Repo này công khai.

## Đã làm

- [x] `BUDGET 2` tự cập nhật từ web, tức thì qua webhook.
- [x] 2 tab lộ trình chi tiết, dọc và ngang, thứ tự quán giống web.
- [x] Khoá 3 tab tự ghi.
- [x] Phát hiện sửa tay và tự trả về như web.
- [x] Khung Web ↔ Google Sheets trong tab Timeline (v=75).
- [x] Thêm 6 điểm theo `TIMELINE 2`: Nem nướng Bà Hùng (12/1); Là Việt Coffee, Cơm niêu Như Ngọc, Still Cafe (13/1); Ga Đà Lạt, Bún bò Thiên Trang (14/1).

Đã thử trên bản thật, tất cả đạt: sửa số tiền, sửa tên quán, xoá nguyên một cột, bấm nút trên web, sửa `TIMELINE 2` rồi xem web tự tải lại, thêm và gỡ quán trên web.

## Chưa làm, cần nhóm quyết

- [ ] **Quyền chia sẻ Google Sheet:** ai có link cũng đang sửa được `TIMELINE`, `TIMELINE 2`, `BUDGET`. Nên đổi thành Người xem rồi thêm từng người.
- [ ] **Tối 14/1:** `TIMELINE 2` ghi về Đơn Dương nhậu, web vẫn có lẩu Ba Toa và cà phê Thông Ơi.
- [ ] **4 mã quán không còn trong `web/data.js`:** `cf-melinh`, `an-ganuong` (điểm chính) và `cf-wildernest`, `cf-gach` (dự phòng) vẫn nằm trong `plan:d3`. Web bỏ qua, không báo lỗi.
- [ ] **Sáng 14/1:** `TIMELINE 2` ghi go cart, trượt núi. Web chưa có điểm go cart; thác Datanla (có máng trượt) đang ở 13/1.

## Giới hạn đã biết

- Chỉ đổi màu chữ, cỡ chữ hoặc độ rộng cột thì script không coi là lệch.
- Xoá hoặc đổi tên hẳn một tab thì script không tự tạo lại, web sẽ báo lỗi. Khôi phục bằng File > Version history.
- Sửa Sheets qua API (không phải người sửa trên giao diện) thì không kích hoạt ngay, phải chờ lượt kiểm tra mỗi giờ hoặc bấm nút trên web.
- Thứ tự quán trong một buổi xếp theo quãng đường gần nhất, không theo bữa ăn.
- Danh sách quán trong `data.js` được script lưu tạm 6 giờ. Muốn lấy ngay thì bấm Đồng bộ ngay trên Sheets.
