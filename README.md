# grocery-cms

Trang quản trị (CMS) — website tạp hoá online (React, Vite, TypeScript, shadcn/ui).

## Yêu cầu

- Node 24 — dự án có `.nvmrc`, chạy `nvm use` trong thư mục dự án
- Dùng **npm** (không dùng yarn/pnpm — chỉ commit `package-lock.json`)

## Chạy

```bash
nvm use
npm install
cp .env.example .env   # lần đầu
npm run dev
```

Mở http://localhost:5173. Các request `/api` được Vite chuyển tiếp sang backend ở
http://localhost:8080 — chạy `grocery-backend` trước (xem README của repo đó).

## Lệnh khác

| Việc | Lệnh |
|---|---|
| Chạy test | `npm test` (hoặc `npm run test:watch`) |
| Kiểm tra lint | `npm run lint` |
| Kiểm tra type | `npm run typecheck` |
| Format code | `npm run format` (kiểm không sửa: `npm run format:check`) |
| Build production | `npm run build` |
| Thêm component shadcn | `npx shadcn@latest add <tên>` (vd `table`, `dialog`) |

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [`DESIGN.md`](DESIGN.md) | Hệ thiết kế đã duyệt: màu, chữ, thành phần, trạng thái, cách hiển thị lỗi API |
| [`CLAUDE.md`](CLAUDE.md) | Quy ước dự án: cấu trúc thư mục, gọi API, chữ giao diện, token thiết kế, test, git |
| `../grocery-backend/docs/api/` | Hợp đồng API của từng tính năng |
| [`docs/design-ref/`](docs/design-ref/) | Tài liệu tham khảo bên ngoài — không phải thiết kế của dự án |

## Biến môi trường

| Biến | Bắt buộc | Ý nghĩa |
|---|---|---|
| `VITE_API_BASE_URL` | Có | Gốc API: `/api` khi dev (qua proxy), hoặc URL http(s) của backend khi triển khai |

Biến `VITE_*` được nhúng vào JavaScript gửi cho trình duyệt: không đặt secret ở đây.

## CI

Mỗi PR chạy `.github/workflows/ci.yml`: lint, kiểm định dạng, kiểm kiểu, test, build.
