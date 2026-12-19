# Đà Lạt 2027 — Web lập kế hoạch nhóm

- **Web đang chạy (Production):** https://dalat2027.vercel.app
- **Repo GitHub:** https://github.com/trungnguyencore/dalat2027
- **Nhánh làm việc:**
  - `main`: **Production** — chỉ khi push hoặc gộp Pull Request vào `main` thì mới tự động cập nhật lên https://dalat2027.vercel.app.
  - `dev`: **Development** — nơi làm việc chung của các dev; push lên `dev` chỉ chạy kiểm tra CI, **không** đụng vào bản chính đang chạy.

## 1. Clone & chạy local ngay

```bash
git clone https://github.com/trungnguyencore/dalat2027.git
cd dalat2027
git checkout dev
cd web
npx serve . -l 8000
# hoặc: python -m http.server 8000
```

Mở http://localhost:8000:
- Ở chế độ local tĩnh (không chạy `/api/auth`), web tự chạy chế độ **Offline (`localStorage`)** với mã nhóm mặc định `dalat2027` — thoải mái dev & test giao diện mà không làm hỏng dữ liệu nhóm trên Supabase.

## 2. Quy trình đẩy code (`dev` → Pull Request → `main`)

```bash
# Làm việc trên nhánh dev
git checkout dev
git pull origin dev
# ... sửa code trong web/ ...
git add web/
git commit -m "Mô tả thay đổi"
git push origin dev
```

- Khi còn đang làm dở: cứ giữ trên `dev` (GitHub Actions vẫn tự check lỗi cú pháp giúp bạn).
- Khi đã kiểm tra ổn và muốn cập nhật lên web chính: mở **Pull Request từ `dev` → `main`** trên GitHub rồi **Merge** (hoặc push thẳng vào `main`) → Vercel tự động cập nhật https://dalat2027.vercel.app trong ~10 giây (hỗ trợ cả chủ repo lẫn collaborator, không cần cài Vercel).

> **Mẹo chống cache:** Khi sửa `styles.css`, `app.js`, `route.js`, `store.js` hoặc `data.js`, tăng số `?v=...` trong `web/index.html` lên 1 đơn vị.

## 3. Cấu trúc mã nguồn (`web/`)

- `web/index.html`: khung HTML 4 tab (`Lộ trình`, `Địa điểm`, `Chi phí`, `Lịch`) + bảng theo dõi độ trễ API (`ms`).
- `web/styles.css`: giao diện **Liquid Glass** (Light/Dark, Mobile & Desktop, animation mượt, giữ 100% màu gốc bản đồ OpenStreetMap).
- `web/app.js`: logic giao diện, trình phát lộ trình, bảng Excel chi phí, lịch rảnh, lọc 70 địa điểm, theo dõi & ping độ trễ API (`ms`).
- `web/route.js`: thuật toán định tuyến OSRM đi thẳng tới đỉnh quay đầu `C` → cho phép trùng đường chiều về & rẽ 1 nhánh gọn → về Phòng.
- `web/store.js`: đồng bộ thời gian thực qua Supabase (`public.kv`) + đo độ trễ `ms` + fallback `localStorage`.
- `web/data.js`: 70 địa điểm đã lọc seeding & lịch mặc định (**không sửa tay** — sửa `web/tools/build_data.py` rồi chạy `python tools/build_data.py` trong `web/`).
- `web/api/auth.js`, `web/api/resolve.js`: Vercel serverless functions đọc hoàn toàn từ biến môi trường (`GROUP_PASSCODE`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`) và trả `Server-Timing` + `ms`.
- `web/.env.example`: danh sách mẫu 3 biến môi trường (không commit file `.env` thật).
