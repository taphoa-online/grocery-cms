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
| `VITE_API_BASE_URL` | Có | Gốc API. Dùng `/api` ở mọi môi trường: dev đi qua proxy Vite, production đi qua reverse proxy cùng origin với CMS |

**Production**: CMS và API phải **cùng origin** và chạy **HTTPS**; reverse proxy chuyển tiếp `/api` sang backend.
Trỏ `VITE_API_BASE_URL` sang domain khác thì không đăng nhập được: cookie `admin_refresh` là `SameSite=Strict` +
`Secure`, và backend không bật CORS.

Reverse proxy phải cho thân request **≥ 6MB** (ảnh tối đa 5MB, vd. nginx `client_max_body_size 6m`) và chờ phản hồi
**≥ 120 giây**, nếu không tải ảnh sẽ lỗi 413 hoặc 504.

Biến `VITE_*` được nhúng vào JavaScript gửi cho trình duyệt: không đặt secret ở đây.

## CI

Mỗi PR chạy `.github/workflows/ci.yml`: lint, kiểm định dạng, kiểm kiểu, test, build.
