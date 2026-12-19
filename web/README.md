# Đà Lạt 2027 — Thư mục Web

Xem hướng dẫn đầy đủ cách clone, chạy local và auto-deploy tại [README.md](../README.md) ở thư mục gốc.

## Chạy nhanh local

```bash
cd web
npx serve . -l 8000
# hoặc: python -m http.server 8000
```

## Cập nhật dữ liệu địa điểm

```bash
cd web
python tools/build_data.py
node --check data.js
```

## Biến môi trường trên Vercel Production

- `GROUP_PASSCODE`: mã nhóm đăng nhập
- `SUPABASE_URL`: URL dự án Supabase
- `SUPABASE_ANON_KEY`: anon public key của Supabase
