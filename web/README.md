# Đà Lạt 2027 – plan nhóm

Web tĩnh (HTML + JS) + 1 hàm serverless `api/resolve.js` đọc link Google Maps.

## Cấu trúc
- `index.html`, `styles.css`, `app.js`: giao diện và logic
- `route.js`: làm tròn thời gian, ma trận OSRM, sắp thứ tự điểm, xếp giờ
- `data.js`: địa điểm, toạ độ, lộ trình mặc định 3 ngày (tạo từ `tools/build_data.py`)
- `store.js`, `config.js`, `supabase.sql`: lưu dữ liệu chung bằng Supabase
- `api/resolve.js`: đổi link Maps (kể cả maps.app.goo.gl) thành toạ độ

## Bật dữ liệu chung (Supabase, miễn phí)
1. Tạo project ở supabase.com
2. SQL Editor > dán `supabase.sql` > Run
3. Project Settings > API: chép `Project URL` và `anon public key` vào `config.js`

## Deploy
```
npx vercel login
npx vercel --prod
```
