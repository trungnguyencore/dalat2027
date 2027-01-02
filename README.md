# Đà Lạt 2027 — Web lập kế hoạch nhóm

- **Production:** https://dalat2027.vercel.app
- **Repo GitHub:** https://github.com/trungnguyencore/dalat2027

## 1. Tính năng chính (`v59`)

- **4 tab giao diện Liquid Glass (Sáng / Tối, PC & Mobile):**
  1. **Lộ trình (`#lo-trinh`):** 20 mẫu lịch trình gọn trong bán kính `≤ 7.1 km` quanh Đà Lạt, bản đồ OpenStreetMap màu gốc + trình phát tuyến đường, thời tiết Đà Lạt realtime cache SWR, lịch tập trung 2 nhóm `11/1 → 12/1`, **Xuất lịch đa định dạng** (`.xlsx`, `.html`/In PDF, `.ics` Google/Apple Calendar, `.json`, `.csv`, Zalo).
  2. **Timeline (`#timeline`):** proxy server `/api/sheet` render bảng Google Sheets native **chỉ xem** (ẩn hoàn toàn link/ID khỏi GitHub, DOM/F12 & `/api/auth`), hỗ trợ lăn chuột / 2 ngón pinch zoom, kéo pan, toàn màn hình; mở hoặc yêu cầu quyền Write phải xác nhận lại mật khẩu nhóm qua vé HMAC 45 giây.
  3. **Địa điểm (`#dia-diem`):** 90 địa điểm Đà Lạt, tìm kiếm/lọc/sắp xếp, modal chi tiết ảnh + menu/giá vé + bình chọn nhóm, cảnh báo điểm xa trung tâm.
  4. **Chi phí (`#chi-phi`):** bảng tính công thức sống (`=500+300`, `200x2`), trạng thái đóng linh hoạt (`Chưa → Đủ ✓ → Thiếu → Không cần`), nắm kéo thả nguyên 1 hàng mượt trong khuôn `tbody` (PC + Mobile), xuất `.xlsx` (công thức thật), `.html`, `.json`, `.csv`, cùng tab **Dự trù** theo hạng mục.

## 2. Chạy local nhanh (không cần `npm install`)

1. Copy `.env.example` thành `.env` (hoặc `web/.env`) và điền biến môi trường nhóm.
   - `.env`, `*.sql`, `*.xlsx`, `*.csv` đều đã bị chặn trong `.gitignore`.
2. Chạy dev server:
   ```bash
   npm run dev
   ```
   Mở **http://localhost:3000** (chạy đủ web tĩnh + `/api/auth` + `/api/sheet` + `/api/weather` + `/api/resolve`).
3. Kiểm tra cú pháp toàn bộ 10 file JS trước khi push:
   ```bash
   npm run check
   ```

## 3. Cấu trúc thư mục

```text
dalat2027/
├── .env.example            # Mẫu biến môi trường (trống giá trị)
├── .github/workflows/      # CI check & auto-deploy Production
├── dev.js                  # Dev server local mô phỏng Vercel
├── package.json            # Scripts: dev, check
├── REPORT.md               # Nhật ký kiểm toán & nâng cấp hệ thống
├── apps-script/            # Script chạy trong Google Sheets (dán tay, không tự deploy)
├── docs/SHEET-SYNC.md      # Đồng bộ Web ↔ Google Sheets: cách chạy, đã làm, chưa làm
└── web/                    # Thư mục deploy chính trên Vercel
    ├── index.html          # Khung HTML 4 tab + modals
    ├── styles.css          # Liquid Glass UI (Light/Dark, Mobile/PC)
    ├── app.js              # Logic giao diện, tương tác, đồng bộ
    ├── route.js            # Thuật toán tối ưu đường đi & OSRM fallback
    ├── store.js            # Đồng bộ Supabase Realtime + localStorage
    ├── export.js           # Xuất Chi phí & Lịch trình (.xlsx/.html/.ics/.json/.csv)
    ├── data.js             # 90 địa điểm & lịch mặc định
    ├── config.js           # Cấu hình fallback offline
    ├── vercel.json         # Security headers & Edge SWR cache
    ├── api/                # Serverless APIs: auth, sheet, weather, resolve
    └── tools/              # Script tạo data (bị loại khỏi deploy Vercel)
```
