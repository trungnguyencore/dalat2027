# Báo Cáo Kiểm Toán & Nâng Cấp Hệ Thống — Đà Lạt 2027 (`v59`)

- **Thời điểm hoàn thành:** 2026-12-31
- **Production URL:** https://dalat2027.vercel.app
- **Repository:** https://github.com/trungnguyencore/dalat2027 (`main`)
- **Trạng thái kiểm thử:** 10/10 file JS đạt `node --check`, 6/6 bộ kiểm thử tự động (CI tĩnh, Bảo mật/Git, Thuật toán định tuyến, Công thức tiền, API/Rate-limit, Xuất file) **PASS 100%**.

---

## 1. Tóm Tắt Đối Chiếu: Prompt Nhận Được → Hành Động → Đầu Ra

| # | Yêu cầu từ Prompt | Hành động đã thực hiện | Đầu ra & File ảnh hưởng |
|---|---|---|---|
| 1 | **Hoàn thiện giao diện dễ nhìn, Sáng/Tối & tối ưu phía điện thoại từ A–Z** | - Tinh chỉnh token độ tương phản Dark/Light (`--line`, `--line2`), placeholder rõ nét.<br>- Bổ sung token thích ứng Sáng/Tối cho bảng Timeline native (`--sheet-cell-bg`, `--sheet-cell-ink`, `--sheet-cell-bd`, `--sheet-outer-bd`) tránh chói trắng khi bật Dark Mode.<br>- Đồng bộ giao diện Dark/Light cho popup & nút zoom Leaflet (giữ 100% màu bản đồ OpenStreetMap gốc, không dùng `grayscale`).<br>- Chống tự động phóng to trên iOS Safari (`font-size: 16px` cho input ≤ 768px), bật chạm tức thì (`touch-action: manipulation`, `-webkit-tap-highlight-color: transparent`), thêm `<meta name="theme-color">` Sáng/Tối.<br>- Tối ưu rail timeline màn hình nhỏ (`5.4em`), căn chỉnh popover `Xuất lịch ▾` không tràn màn hình, bổ sung **pinch-to-zoom 2 ngón** trên điện thoại cho bảng Timeline. | `web/styles.css` (`1130` block CSS cân bằng)<br>`web/index.html` (`v=59`)<br>`web/app.js` |
| 2 | **Cải thiện các thuật toán logic** | - **`web/route.js`:** thêm `AbortController` timeout `4.5s` cho OSRM `matrix()`/`leg()` (mạng yếu không bị treo), giới hạn cache `dl27-osrm` tối đa `160` mục (FIFO), nâng cấp `parseOpenWindow()` hiểu thêm `6h - 22h`, `06h30–21h00`, `24/7`, `mở cả ngày`; nâng cấp `solve()` cho `n > 9` điểm bằng tinh chỉnh cục bộ **2-opt + relocate**.<br>- **`web/app.js`:** chuẩn hoá `evalMoneyExpr()` chống chia cho `0` (`100/0 -> null`), hỗ trợ phẩy thập phân VN & đơn vị `k`; thêm cờ `isRowDragging` chặn Realtime ghi đè DOM khi đang kéo hàng bảng Chi phí; phím `Esc` tự xoá nhanh ô tìm kiếm khi đang focus.<br>- **Mẫu lịch trình & định vị:** toàn bộ 20 mẫu & lịch mặc định (`D.plan`) chỉ giữ điểm gần trung tâm Đà Lạt (`≤ 7.04 km`), trừ điểm nặng gợi ý quán > 8 km. | `web/route.js`<br>`web/app.js`<br>`web/data.js`<br>`web/tools/build_data.py` |
| 3 | **Bảo mật thông tin toàn diện** | - **`web/vercel.json` & `dev.js`:** gắn bộ security headers toàn cục (`X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `Permissions-Policy`).<br>- **`web/api/auth.js`:** chống brute-force theo IP (`15` lần sai / 5 phút → `429`), không trả URL/ID Google Sheets.<br>- **`web/api/sheet.js`:** proxy đọc bảng native (ẩn hoàn toàn URL/ID khỏi F12/DOM/GitHub), xác thực lại mật khẩu nhóm qua vé HMAC 45 giây trước khi `302`, chống brute-force (`12` lần sai / 5 phút → `429`), timeout `8s`, giới hạn file tối đa `5 MB`.<br>- **`web/api/resolve.js` & `web/api/weather.js`:** khoá chỉ cho `GET` (`405`), gỡ CORS wildcard `*`, thêm timeout `5s` mỗi bước redirect, kiểm tra biên toạ độ chống SSRF.<br>- **`web/app.js` & `web/store.js`:** lọc regex hex `#RRGGBB` trước khi gắn style ô bảng; loại trừ hoàn toàn `cfg:sheetUrl` khỏi client Supabase & `localStorage`. | `web/vercel.json`<br>`dev.js`<br>`web/api/auth.js`<br>`web/api/sheet.js`<br>`web/api/resolve.js`<br>`web/api/weather.js`<br>`web/store.js`<br>`web/app.js` |
| 4 | **Không push file chứa dữ liệu nhạy cảm như `.sql`, `.xlsx`, `.env`** | - Gỡ `web/supabase.sql` và `EOYT2024.xlsx` khỏi Git index bằng `git rm --cached` (**giữ nguyên bản gốc an toàn trên máy local**, không đẩy lên GitHub công khai).<br>- Mở rộng `.gitignore` và `web/.vercelignore` chặn triệt để `*.sql`, `*.xlsx`, `*.xls`, `*.csv`, `*.dump`, `*.bak`, `*.log`, `.env`, `.env.*`. | `.gitignore`<br>`web/.vercelignore`<br>`git ls-files` (`0` file `.sql`/`.xlsx`/`.env`) |
| 5 | **Điều chỉnh, dọn dẹp lại cấu trúc thư mục chỉnh chu** | - Xoá thư mục legacy cũ `app/` (bản v1 không còn dùng: `app/index.html`, `app/app.js`, `app/places.js`, `app/places.json`).<br>- Gộp cấu hình mẫu còn 1 file `.env.example` chuẩn (bổ sung `PRIVATE_SHEET_URL=`), xoá trùng lặp `web/.env.example` và `web/README.md`.<br>- Cập nhật `README.md` gốc phản ánh đúng kiến trúc `v59`. | `README.md`<br>`.env.example`<br>Thư mục repo gọn còn **27 file** được theo dõi |
| 6 | **Ghi lại toàn bộ nhật ký vào 1 file `.md` để kiểm tra sau** | Tạo báo cáo tổng hợp chi tiết này (`REPORT.md`) không chứa bất kỳ mật khẩu, URL/ID riêng hay nội dung SQL nào. | `REPORT.md` |

---

## 2. Chi Tiết Nâng Cấp Giao Diện A–Z (Light/Dark & Mobile/PC)

- **Header & Thanh điều hướng:**
  - Desktop: 1 hàng gọn kết hợp logo, badge `12–14/01 · 3N2Đ`, người đang chọn, bảng đo độ trễ API (`ms`), nút chuyển Sáng/Tối và 4 tab pill (`Lộ trình`, `Timeline`, `Địa điểm`, `Chi phí`).
  - Mobile: dock nổi Liquid Glass 4 cột cố định đáy màn hình có vùng đệm `safe-area-inset-bottom`, chạm tức thì không trễ 300ms, font input `16px` chống zoom ngoài ý muốn trên iOS.
- **Tab 1 — Lộ trình (`#lo-trinh`):**
  - Ưu tiên chiều rộng cột timeline (`1.22fr : 1fr` trên desktop), thẻ **Day Hero** tóm tắt nhanh ngày/giờ/số điểm/chi phí/km/tỷ lệ Sáng–Chiều–Tối.
  - Thanh chặng di chuyển dạng chip có icon xe máy + `Chỉ đường ↗`, giữ nguyên lịch tập trung 2 nhóm `11/1 → 12/1`.
  - Menu **Xuất lịch ▾** đầy đủ 6 định dạng: `.xlsx` (2 sheet có công thức `=SUM`), `.html` (in/lưu PDF), `.ics` (Lịch Google/Apple), `.json`, `.csv`, và sao chép dán Zalo.
- **Tab 2 — Timeline (`#timeline`):**
  - Hiển thị bảng Google Sheets dạng native HTML **chỉ xem** (không có `<iframe>`, không có `href` lộ trên F12, không có nút đổi/gỡ link).
  - Nền bảng tự thích ứng Dark Mode (ô trống dùng màu tối dịu mắt, ô có màu giữ nguyên sắc độ + chữ tương phản tự động).
  - Hỗ trợ **lăn chuột** (PC), **pinch 2 ngón** (Mobile), kéo di chuyển bảng, nút `− / 100% / + / Vừa khung` và chế độ **Toàn màn hình (`Esc`)**.
  - Bấm **Mở Sheets ↗** hoặc **Chỉnh sửa (Quyền Write)** đều yêu cầu nhập lại mật khẩu nhóm qua modal bảo mật.
- **Tab 3 — Địa điểm (`#dia-diem`):**
  - 90 địa điểm kèm tìm kiếm (`Esc` xoá nhanh), lọc theo nhóm/view tối/tránh mưa, cảnh báo rõ các điểm `Xa trung tâm (~XX km)`, modal chi tiết đầy đủ ảnh + menu/giá vé + bình chọn nhóm.
- **Tab 4 — Chi phí (`#chi-phi`):**
  - Không còn cột `STT`, không còn nút `4 mục cố định`, không còn nút `↑↓`.
  - **Nắm kéo nguyên 1 hàng** (trừ hàng tiêu đề `thead` & hàng `TỔNG`) mượt trong khuôn `tbody` trên cả PC lẫn Mobile, tự khoá re-render khi đang kéo để tránh giật khi Supabase đồng bộ realtime.
  - Nút trạng thái linh hoạt (`Chưa → Đủ ✓ → Thiếu → Không cần`), công thức sống, xuất `.xlsx` / `.html` / `.json` / `.csv`.

---

## 3. Cấu Trúc Thư Mục Sau Khi Dọn Dẹp

```text
dalat2027/
├── .env.example                 # Mẫu biến môi trường (không chứa giá trị thật)
├── .github/workflows/deploy.yml # CI kiểm tra cú pháp/tĩnh & tự động deploy main
├── .gitignore                   # Chặn .env*, *.sql, *.xlsx, *.csv, *.log, *.bak
├── AGENTS.md                    # Quy tắc thư viện skill dùng chung
├── README.md                    # Tài liệu dự án chuẩn v59
├── REPORT.md                    # File báo cáo kiểm toán này
├── dev.js                       # Server dev local + security headers
├── package.json                 # Scripts: dev, check (10 file JS)
└── web/                         # Gốc deploy trên Vercel
    ├── .gitignore
    ├── .vercelignore            # Loại tools/, *.sql, *.xlsx, *.md, .env* khỏi deploy
    ├── api/
    │   ├── auth.js              # Xác thực mã nhóm + rate-limit + headers
    │   ├── resolve.js           # Đọc link Google Maps + timeout + chống SSRF
    │   ├── sheet.js             # Proxy native Google Sheets + HMAC ticket + rate-limit
    │   └── weather.js           # Thời tiết Đà Lạt Edge/RAM SWR cache
    ├── tools/                   # Bộ tạo dữ liệu offline (không deploy lên Vercel)
    │   ├── build_data.py
    │   ├── coords.json
    │   ├── geocode.py
    │   └── places_src.json
    ├── app.js
    ├── config.js
    ├── data.js
    ├── export.js
    ├── index.html
    ├── route.js
    ├── store.js
    ├── styles.css
    └── vercel.json
```

### Danh sách file đã loại khỏi Git / thư mục:
- **Gỡ khỏi Git (vẫn giữ an toàn trên máy local, bị chặn bởi `.gitignore`):** `web/supabase.sql`, `EOYT2024.xlsx`.
- **Đã xoá (legacy/trùng lặp không còn sử dụng):** `app/index.html`, `app/app.js`, `app/places.js`, `app/places.json`, `web/.env.example`, `web/README.md`.
- **Tuyệt đối không chạm & không đẩy:** `web/.env` (giữ nguyên local, luôn bị ignore).

---

## 4. Nhật Ký Kiểm Thử Tự Động & Xác Minh

### Kiểm thử trước khi đẩy (`local sandbox`)
1. **`npm run check`:** **PASS** (10/10 file: `dev.js`, `web/data.js`, `web/route.js`, `web/store.js`, `web/export.js`, `web/app.js`, `web/api/auth.js`, `web/api/resolve.js`, `web/api/weather.js`, `web/api/sheet.js`).
2. **Static CI:** **PASS** — `153` ID HTML duy nhất, `1130` block CSS cân bằng, toàn bộ asset `?v=59`, `0` `grayscale`, `0` `type="number"`, `0` `alert()`/`confirm()`.
3. **Git-Index & Privacy Audit:** **PASS** — `0` file `.sql`, `0` file `.xlsx`, `0` file `.env`, `0` file `app/` trong `git ls-files`; `0` rò rỉ link/ID Google Sheets, địa chỉ riêng hay tên khách sạn Home chính trên toàn bộ file tracked.
4. **Thuật toán định tuyến (`web/route.js`):** **PASS** — `parseOpenWindow` đạt 5/5 mẫu (`6h - 22h`, `06h30–21h00`, `24/7`, `Mở cả ngày`, `Từ 4:30`); `D.plan` 3/3 ngày `grade=clean`, `openConflict=0`; bộ `n=11` điểm chạy 2-opt + relocate hoàn tất sạch (`29.8 km`).
5. **Bộ tính công thức (`evalMoneyExpr`):** **PASS** — 7/7 trường hợp (`=500+300`, `200x2`, `1,5x2`, `500k+200k`, `(150+50)x3`, `100/0 -> null`, `Xe Sài Gòn -> null`).
6. **Bảo mật API:** **PASS** — `auth.js` (`GET 200`, `POST 401`, brute-force `429`, headers chuẩn, không có `privateSheetUrl`), `sheet.js` (`401`, vé HMAC `200` không lộ URL, `302` redirect, brute-force `429`, parse chuẩn file `.xlsx` 2 sheet), `resolve.js` (`405` trên POST, chặn SSRF metadata IP, bỏ CORS `*`), `weather.js` (`405` trên POST, bỏ CORS `*`).
7. **Xuất file (`web/export.js`):** **PASS** — round-trip parse lại được cả `SheetExport` (`14,848 B`, 2 sheet) và `TripExport` (`14,034 B`, 2 sheet).

### Xác minh Production sau khi push (`https://dalat2027.vercel.app`, commit `ca10f1b`)
- **`GET /`:** `HTTP 200 OK`, `HTML v=59: True`, `theme-color: True`, `sheet leak: False`.
- **Security Headers live trên Production:**
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: no-referrer`
  - `X-Frame-Options: DENY`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- **`GET /api/auth`:** `HTTP 200 OK`, `{"ok":true,"requirePasscode":true,"hasCloud":true,"ms":1}` (không lộ `privateSheetUrl`).
- **`GET /api/sheet?action=data` (không có mã nhóm):** `HTTP 401 Unauthorized`, `{"ok":false,"error":"Cần xác thực mã nhóm.","ms":1}`.
- **`POST /api/resolve`:** `HTTP 405 Method Not Allowed`, `{"error":"Method not allowed","ms":1}`.
- **`GET /api/weather`:** `HTTP 200 OK` (Edge/RAM SWR cache hoạt động ổn định).
- **Trạng thái Git sạch:** `web/supabase.sql`, `EOYT2024.xlsx` và `web/.env` được giữ an toàn trên local, hoàn toàn **không nằm trên GitHub**.
