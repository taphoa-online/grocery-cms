# CLAUDE.md — grocery-cms

Trang quản trị (React 19, TypeScript, Vite, Tailwind 4, shadcn/ui) cho website bán tạp hoá. Gọi API
của `grocery-backend` (repo cạnh bên: `../grocery-backend`). Repo **public**.

## Lệnh

| Việc | Lệnh |
|---|---|
| Đúng phiên bản Node | `nvm use` (Node theo `.nvmrc`; shell không tương tác có thể đang ở Node khác) |
| Cài thư viện | `npm install` (chỉ npm, commit `package-lock.json`) |
| Chạy dev | `npm run dev` → http://localhost:5173 |
| Lint / type / build | `npm run lint` · `npm run typecheck` · `npm run build` |
| Thêm component shadcn | `npx shadcn@latest add <tên>` |
| Test | `npm test` (chạy một lần) · `npm run test:watch` (chạy lại khi sửa) · một file: `npx vitest run <đường-dẫn>` |

Backend cho dev chạy ở cửa sổ `grocery-backend`: `docker compose up -d` rồi
`mise exec -- ./mvnw spring-boot:run` (http://localhost:8080).

## Tài liệu phải đọc trước khi làm

- `DESIGN.md` — hệ thiết kế đã duyệt (màu, chữ, thành phần, trạng thái, map lỗi → hiển thị).
- `../grocery-backend/docs/api/<tính-năng>.md` — hợp đồng API; `../grocery-backend/docs/erd.md` — dữ liệu.
- `docs/design-ref/` — tài liệu tham khảo bên ngoài, **không** phải thiết kế của dự án.

## Cấu trúc

- `src/components/ui/` — component shadcn (sinh bằng CLI, hạn chế sửa tay).
- `src/lib/` — tiện ích dùng chung. Hàm pure của tính năng đặt cạnh tính năng; test đặt cạnh file,
  cùng tên đuôi `.test.ts(x)` (vd. `map-problem.ts` → `map-problem.test.ts`).
- `src/test/` — cấu hình test dùng chung (`setup.ts`: matcher jest-dom, dọn DOM sau mỗi test).
- Alias `@/` → `src/`.

## Quy ước bắt buộc

- **Hàm pure**: logic quyết định (map mã lỗi, dựng payload, quyết định trường khoá/ẩn, biến đổi dữ
  liệu API, tính thứ tự) tách thành hàm pure không import React, không gọi API, không tự đọc thời
  gian (truyền vào). Component/hook chỉ nối dây. Mỗi hàm pure mới/sửa có unit test đúng/sai/biên.
- **Lỗi API**: rẽ nhánh theo `code`, không theo `detail`; lỗi trường theo `errors[].field`; banner/toast
  lỗi hiện `traceId`. Sửa có `version` → gửi lại `version`, xử lý 409.
- **Thiết kế**: chỉ dùng token trong `DESIGN.md` (map sang biến CSS shadcn ở `src/index.css`). Đổi
  thiết kế → sửa `DESIGN.md` trước. Lõi thương hiệu dùng chung với `grocery-storefront`.
- **Tiếng Việt**: mọi chữ trên giao diện có dấu; thời gian hiển thị giờ Việt Nam (API trả UTC).
- **Bảo mật**: không secret trong code hay `VITE_*` (lộ ra trình duyệt); không `dangerouslySetInnerHTML`
  với dữ liệu API.
- **Git**: mọi thay đổi vào `main` qua PR, chỉ Rebase and merge → mỗi commit phải build/lint/test xanh.
  Commit theo Conventional Commits, mô tả tiếng Việt có dấu.

## Checklist riêng của dự án

Phần 3 của `~/.claude/feature-checklist.md`. Mỗi khi review ra lỗi hoặc có sự cố, thêm một dòng.

- Spec Kit (`.specify/`, `.claude/`, `specs/`) để cục bộ, đã `.gitignore` — giống `grocery-backend`.
- Test: Vitest + jsdom + Testing Library + jest-dom; giả lập API bằng MSW (`msw`) — không mock `fetch` tay.
  Import `describe/it/expect/vi` từ `vitest` (không bật globals). Tìm phần tử theo vai trò/nhãn
  (`getByRole`), không theo class CSS.
- Node theo `.nvmrc` (24): cài gói bằng Node khác có thể làm lệch `package-lock.json`.
- Font: dùng Inter (subset `latin` + `vietnamese`) theo `DESIGN.md`, thay Geist mặc định của shadcn.
  Kiểm tra hiển thị dấu chồng (ễ, ậ, ượ) khi đổi font hoặc bật tính năng OpenType.
