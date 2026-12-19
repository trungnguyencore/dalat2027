# Đà Lạt 2027 — Web lập kế hoạch nhóm

- **Web đang chạy (Production):** https://dalat2027.vercel.app
- **Repo GitHub:** https://github.com/trungnguyencore/dalat2027 (nhánh chính: `master`)

## 1. Clone & chạy dev trên máy (không cần cấu hình phức tạp)

```bash
git clone https://github.com/trungnguyencore/dalat2027.git
cd dalat2027/web
```

Chạy server tĩnh local bằng **1 trong 2 cách**:

```bash
# Cách A (Node.js)
npx serve . -l 8000

# Cách B (Python)
python -m http.server 8000
```

Mở http://localhost:8000 trên trình duyệt:
- Ở chế độ local (khi không chạy `/api/auth`), web tự bật chế độ **Offline (`localStorage`)** với mã nhóm mặc định `dalat2027` — thoải mái chỉnh giao diện, thử lộ trình, chi phí, lịch rảnh mà không làm hỏng dữ liệu thật của nhóm trên cloud.

## 2. Đẩy code & tự động cập nhật lên mạng (Auto-Deploy)

Chỉ cần làm việc bình thường trên Git:

```bash
git pull origin master
# ... sửa code trong thư mục web/ ...
git add web/
git commit -m "Mô tả thay đổi"
git push origin master
```

Khi `git push origin master`:
1. **GitHub Actions** (`.github/workflows/deploy.yml`) tự động chạy `node --check` kiểm tra lỗi cú pháp toàn bộ file JS và kiểm tra ràng buộc CSS/HTML.
2. Nếu đạt chuẩn, **Vercel tự động build & cập nhật thẳng lên https://dalat2027.vercel.app** (hỗ trợ cả chủ repo lẫn collaborator như `Terrykozte` thông qua Deploy Hook — không cần đăng nhập Vercel).

> **Mẹo chống cache trình duyệt:** Mỗi lần sửa `styles.css`, `app.js`, `route.js`, `store.js` hoặc `data.js`, nhớ tăng số `?v=...` trong `web/index.html` lên 1 đơn vị để điện thoại cả nhóm nhận bản mới ngay.

## 3. Cấu trúc mã nguồn (`web/`)

- `web/index.html`: khung HTML 4 tab (`Lộ trình`, `Địa điểm`, `Chi phí`, `Lịch`).
- `web/styles.css`: toàn bộ giao diện Light/Dark cho Mobile & Desktop (giữ nguyên 100% màu gốc bản đồ OpenStreetMap, không dùng `grayscale`).
- `web/app.js`: logic giao diện, trình phát lộ trình theo timeline, bảng Excel chi phí, lịch rảnh, lọc địa điểm.
- `web/route.js`: thuật toán định tuyến OSRM chống zíc-zắc, cho phép đi thẳng tới đỉnh C quay đầu → trùng đường chiều về → rẽ nhánh gọn về Phòng.
- `web/store.js`: lớp đồng bộ dữ liệu thời gian thực qua Supabase (`public.kv`) và fallback `localStorage`.
- `web/data.js`: danh sách 70 địa điểm đã lọc seeding & lịch mặc định (**không sửa tay** — sửa `web/tools/build_data.py` rồi chạy `python tools/build_data.py` trong thư mục `web/`).
- `web/api/auth.js`: serverless endpoint kiểm tra mã nhóm (`GROUP_PASSCODE`) và cấp cấu hình Supabase từ biến môi trường Vercel.
- `web/api/resolve.js`: serverless endpoint đọc link Google Maps rút gọn sang toạ độ.
- `web/supabase.sql`: schema bảng `public.kv` và RLS policy cho Supabase.

## 4. Lưu ý quan trọng khi dev

- **Không sửa tay `web/data.js`**: chỉnh `web/tools/build_data.py` và chạy `cd web && python tools/build_data.py`.
- **Không commit secret/token**: không đưa `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `GROUP_PASSCODE` hay `.env` vào Git (các biến này đã cài sẵn trên Vercel Production).
- Trước khi push có thể tự kiểm tra nhanh:
  ```bash
  cd web
  node --check app.js && node --check route.js && node --check store.js && node --check data.js
  ```
