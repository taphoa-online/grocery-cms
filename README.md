# grocery-cms

Trang quản trị (CMS) — website tạp hoá online (React, Vite, TypeScript, shadcn/ui).

## Yêu cầu

- Node 24 — dự án có `.nvmrc`, chạy `nvm use` trong thư mục dự án
- Dùng **npm** (không dùng yarn/pnpm — chỉ commit `package-lock.json`)

## Chạy

```bash
nvm use
npm install
npm run dev
```

Mở http://localhost:5173

## Lệnh khác

| Việc | Lệnh |
|---|---|
| Chạy test | `npm test` (hoặc `npm run test:watch`) |
| Kiểm tra lint | `npm run lint` |
| Kiểm tra type | `npm run typecheck` |
| Format code | `npm run format` |
| Build production | `npm run build` |
| Thêm component shadcn | `npx shadcn@latest add <tên>` (vd `table`, `dialog`) |

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [`DESIGN.md`](DESIGN.md) | Hệ thiết kế đã duyệt: màu, chữ, thành phần, trạng thái, cách hiển thị lỗi API |
| [`CLAUDE.md`](CLAUDE.md) | Quy ước dự án (hàm pure + test, lỗi API, thiết kế, git) |
| `../grocery-backend/docs/api/` | Hợp đồng API của từng tính năng |
| [`docs/design-ref/`](docs/design-ref/) | Tài liệu tham khảo bên ngoài — không phải thiết kế của dự án |
