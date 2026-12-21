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
| Kiểm tra lint | `npm run lint` |
| Kiểm tra type | `npm run typecheck` |
| Format code | `npm run format` |
| Build production | `npm run build` |
| Thêm component shadcn | `npx shadcn@latest add <tên>` (vd `table`, `dialog`) |
