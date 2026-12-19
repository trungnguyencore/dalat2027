# Đà Lạt 2027 — Web lập kế hoạch nhóm

- **Web đang chạy (Production):** https://dalat2027.vercel.app
- **Repo GitHub:** https://github.com/trungnguyencore/dalat2027
- **Nhánh làm việc:**
  - `main`: **Production** — chỉ khi gộp Pull Request (hoặc push) vào `main` thì mới tự động cập nhật lên https://dalat2027.vercel.app.
  - `dev`: **Development** — nhánh làm việc chung của các dev; push lên `dev` chỉ chạy kiểm tra CI, **không** đụng vào bản chính.

## 1. Clone & chạy ngay trên máy (chỉ cần bỏ file `.env` vào thư mục clone)

```bash
git clone https://github.com/trungnguyencore/dalat2027.git
cd dalat2027
git checkout dev
```

1. **Bỏ file `.env`** (do trưởng nhóm gửi riêng, gồm 3 biến như trong [.env.example](.env.example)) vào ngay thư mục `dalat2027/` (hoặc `dalat2027/web/`).
   - File `.env` đã bị chặn sẵn trong `.gitignore` nên `git add .` sẽ **không bao giờ đẩy nhầm `.env` lên GitHub**.
   - Nếu không có `.env`, web vẫn chạy bình thường ở chế độ offline `localStorage` (mã nhóm local: `dalat2027`).
2. **Chạy server dev (không cần `npm install`):**
   ```bash
   npm run dev
   # hoặc: node dev.js
   ```
   Mở **http://localhost:3000** — chạy đầy đủ cả giao diện web, `/api/auth`, `/api/resolve` và đồng bộ Supabase giống hệt bản Vercel.

## 2. Quy trình Pull / Push & Gộp lên Production (`dev` → PR → `main`)

```bash
# Luôn làm việc trên nhánh dev
git checkout dev
git pull origin dev

# Kiểm tra lỗi cú pháp trước khi đẩy
npm run check

# Đẩy lên nhánh dev
git add .
git commit -m "Mô tả thay đổi"
git push origin dev
```

- Khi chưa muốn đưa lên web chính: cứ để trên **`dev`** (GitHub Actions vẫn tự check lỗi cú pháp giúp bạn).
- Khi xong và muốn cập nhật lên https://dalat2027.vercel.app: mở **Pull Request từ `dev` → `main`** trên GitHub rồi bấm **Merge** → GitHub Actions kiểm tra đạt chuẩn và **tự động cập nhật Vercel Production** (không cần cài hay đăng nhập Vercel).

> **Mẹo chống cache:** Khi sửa `styles.css`, `app.js`, `route.js`, `store.js` hoặc `data.js`, tăng số `?v=...` trong `web/index.html` lên 1 đơn vị.

## 3. Cấu trúc mã nguồn (`web/`)

- `dev.js`, `package.json`: dev server local đọc `.env` tự động + lệnh `npm run check`.
- `web/index.html`: khung HTML 4 tab (`Lộ trình`, `Địa điểm`, `Chi phí`, `Lịch`) + bảng theo dõi độ trễ API (`ms`).
- `web/styles.css`: giao diện **Liquid Glass** (Light/Dark, Mobile & Desktop, animation mượt, giữ 100% màu gốc bản đồ OpenStreetMap).
- `web/app.js`: logic giao diện, trình phát lộ trình, bảng Excel chi phí, lịch rảnh, lọc 70 địa điểm, theo dõi & ping độ trễ API (`ms`).
- `web/route.js`: thuật toán định tuyến OSRM đi thẳng tới đỉnh quay đầu `C` → cho phép trùng đường chiều về & rẽ 1 nhánh gọn → về Phòng.
- `web/store.js`: đồng bộ thời gian thực qua Supabase (`public.kv`) + đo độ trễ `ms` + fallback `localStorage`.
- `web/data.js`: 70 địa điểm đã lọc seeding & lịch mặc định (**không sửa tay** — sửa `web/tools/build_data.py` rồi chạy `python tools/build_data.py` trong `web/`).
- `web/api/auth.js`, `web/api/resolve.js`: Vercel serverless functions đọc hoàn toàn từ biến môi trường (`GROUP_PASSCODE`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`) và trả `Server-Timing` + `ms`.
