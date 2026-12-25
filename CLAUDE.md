# CLAUDE.md — grocery-cms

Trang quản trị (React 19, TypeScript, Vite, Tailwind 4, shadcn/ui) cho website bán tạp hoá. Gọi API
của `grocery-backend` (repo cạnh bên: `../grocery-backend`). Repo **public**.

## Lệnh

| Việc | Lệnh |
|---|---|
| Đúng phiên bản Node | `nvm use` (Node theo `.nvmrc`; shell không tương tác có thể đang ở Node khác) |
| Cài thư viện | `npm install` (chỉ npm, commit `package-lock.json`) |
| Biến môi trường | `cp .env.example .env` (thiếu `VITE_API_BASE_URL` thì app dừng ngay khi mở) |
| Chạy dev | `npm run dev` → http://localhost:5173 (`/api` được proxy sang backend :8080) |
| Lint / định dạng / type / build | `npm run lint` · `npm run format:check` · `npm run typecheck` · `npm run build` |
| Thêm component shadcn | `npx shadcn@latest add <tên>` |
| Test | `npm test` (chạy một lần) · `npm run test:watch` (chạy lại khi sửa) · một file: `npx vitest run <đường-dẫn>` |

Backend cho dev chạy ở cửa sổ `grocery-backend`: `docker compose up -d` rồi
`mise exec -- ./mvnw spring-boot:run` (http://localhost:8080).

## Tài liệu phải đọc trước khi làm

- `DESIGN.md` — hệ thiết kế đã duyệt (màu, chữ, thành phần, trạng thái, map lỗi → hiển thị).
- `../grocery-backend/docs/api/<tính-năng>.md` — hợp đồng API; `../grocery-backend/docs/erd.md` — dữ liệu.
- `docs/design-ref/` — tài liệu tham khảo bên ngoài, **không** phải thiết kế của dự án.

## Cấu trúc

```
src/
  app/            routes.tsx (mọi route), paths.ts, providers.tsx, query-client.ts, auth.ts (nối dây phiên)
  components/
    ui/           component shadcn đã chỉnh theo DESIGN.md (button, badge, input, label)
    layout/       AppShell (thanh bên + main), PageHeader
    patterns/     khối dùng lại giữa các màn hình (EmptyState, InlineBanner, Card, Pagination, useLeaveGuard, notify…)
  features/<f>/   mỗi tính năng: api/ (gọi API + query key), components/, lib/ (hàm pure), pages/,
                  test/ (fixture + render trang + máy chủ MSW giả của tính năng; vd. categories/test/)
    products/     sản phẩm: danh sách, trang tạo / sửa, tồn kho, ảnh
    orders/       đơn hàng: danh sách, chi tiết, thao tác trên đơn, số đơn chờ ở thanh bên
    auth/         đăng nhập: thêm session/ (store phiên ngoài React, kênh giữa các tab, hook useAuth)
  pages/          trang không thuộc tính năng nào (Tổng quan, 404, trang lỗi)
  lib/            api/ (axios, interceptor, ApiError), env/, utils.ts (cn), money.ts, pagination.ts, asset-url.ts…
  locales/        vi.ts — toàn bộ chữ hiển thị
  styles/         tokens.css — token thiết kế
  test/           setup.ts, msw-server.ts
```

- Test đặt cạnh file, cùng tên đuôi `.test.ts(x)` (vd. `problem.ts` → `problem.test.ts`).
- Alias `@/` → `src/`. Chỉ tạo thư mục khi có file thật.

## Quy ước bắt buộc

- **Hàm pure**: logic quyết định (map mã lỗi, dựng payload, quyết định trường khoá/ẩn, biến đổi dữ
  liệu API, tính thứ tự) tách thành hàm pure không import React, không gọi API, không tự đọc thời
  gian (truyền vào). Component/hook chỉ nối dây. Mỗi hàm pure mới/sửa có unit test đúng/sai/biên.
- **Gọi API**: chỉ qua `api` (`src/lib/api/client.ts`), không gọi `axios`/`fetch` thẳng. Mọi lỗi là
  `ApiError` (`status`, `code`, `fieldErrors`, `traceId`); mất mạng = `NETWORK_ERROR`, quá giờ = `TIMEOUT`,
  body không phải problem+json = `UNEXPECTED_RESPONSE`. Interceptor mới (vd. gắn token ở 003) thêm trong
  `createHttp` (`src/lib/api/http.ts`); interceptor xử lý 401 phải đăng ký trước `apiErrorInterceptor`.
- **Đăng nhập**: thẻ truy cập chỉ nằm trong bộ nhớ (store `createAuthSession`), không ghi `localStorage`, URL hay
  log. `src/lib/api` không import `features/auth`, chỉ biết `authBridge`; `src/app/auth.ts` nối hai bên và
  `main.tsx` gọi `startAuth()`. `AuthGate` (`App.tsx`) lo lúc đang khôi phục / mất kết nối; `RequireAuth` là nơi
  duy nhất chuyển trang khi phiên kết thúc — component không tự `navigate` sau đăng xuất.
- **Lỗi API**: rẽ nhánh theo `code`, không theo `detail`; lỗi trường theo `fieldErrors[].field`; banner/toast
  lỗi hiện `traceId`. Sửa có `version` → gửi lại `version`, xử lý 409. `SESSION_ENDED` (hết phiên) → không hiện
  gì, trang tự chuyển. `AUTH_FORBIDDEN` → câu chung ở `t.errors.byCode`; mạng/quá giờ/5xx giữ câu đã duyệt của
  từng màn hình. 429: thời gian chờ đọc ở `ApiError.retryAfterSeconds`, không đọc trong `detail`.
- **TanStack Query**: mỗi feature một factory query key (`categoryKeys.all`, `categoryKeys.tree()`…) trong
  `features/<f>/api/`; queryFn truyền `signal` vào `api.get`; mutation thành công thì
  `invalidateQueries({ queryKey: <f>Keys.all })`. Mặc định ở `src/app/query-client.ts`. Ngoại lệ: sản phẩm chỉ làm cũ
  `productKeys.lists()` và tự ghi chi tiết vào cache (`mergeProduct`), để không tải lại form đang sửa.
- **Sản phẩm**: thông tin và tồn kho có `version` **riêng**, lưu hai đường khác nhau. Danh sách không trả `description` →
  ẩn/hiện từ danh sách phải đọc chi tiết rồi mới `PUT`, nếu không sẽ xoá mất mô tả.
- **Đơn hàng**: nút thao tác chỉ theo `allowedActions`, không suy từ `status`. Gặp 409, mất mạng hay 5xx thì đọc lại đơn rồi mới kết luận
  (`actionOutcome`), không tự gửi lại. Từ khoá tìm đơn có thể là số điện thoại khách: nằm trong `state` của trang, không lên URL.
- **Gọi API định kỳ**: chỉ chạy khi vừa có thao tác (`shouldPoll`, `authSession.lastInteractionAt`), nếu không thì 401 → tự gia hạn giữ phiên
  sống mãi, phá quy định hết phiên 30 phút.
- **Tải ảnh**: từng tệp một theo hàng đợi (`lib/upload-queue.ts`), kiểm loại và 5MB trước khi gửi. Mất phản hồi thì đọc lại
  ảnh rồi mới cho thử lại, không tự gửi lại. Tải ảnh và sắp xếp / gỡ khoá lẫn nhau (máy chủ đòi đủ mọi id khi sắp xếp).
- **Route**: khai báo ở `src/app/routes.tsx`, đường dẫn ở `paths.ts` (tiếng Anh, không dấu). Import từ
  `react-router` và `react-router/dom` (bản 8 không còn `react-router-dom`). Trang quản trị mới đặt dưới
  `RequireAuth`. `lazy` viết dạng hàm (`async () => ({ Component })`): dạng object bị react-router sửa tại chỗ,
  router thứ hai dùng chung `routes` trong test sẽ mất trang.
- **Thiết kế**: chỉ dùng token trong `DESIGN.md`. Giá trị ở `src/styles/tokens.css` (primitive → semantic),
  đưa thành class Tailwind ở `src/index.css` (`bg-success-bg`, `text-ink-2`, `text-page-title`,
  `rounded-pill`…); biến thể component viết bằng `cva` trong `src/components/ui`. Không dùng màu mặc định
  của Tailwind (`zinc-*`, `red-*`…) hay mã màu trong component. Đổi thiết kế → sửa `DESIGN.md` trước.
  Không có giao diện tối. Lõi thương hiệu dùng chung với `grocery-storefront`.
- **Chữ giao diện**: không viết chữ thẳng trong code, kể cả khi chỉ có tiếng Việt. Mọi chữ hiển thị (nhãn,
  nút, `aria-label`, tiêu đề, thông báo lỗi theo `code`) nằm ở `src/locales/vi.ts`, dùng qua
  `import { t } from "@/locales"`; câu có biến viết dạng hàm. ESLint chặn chuỗi có dấu tiếng Việt ngoài
  `src/locales` (trừ test và dữ liệu giả); chữ không dấu thì review bắt. Test lấy chữ từ `t` để sửa câu
  không làm vỡ test. Thời gian hiển thị giờ Việt Nam (API trả UTC).
- **Thông báo**: toast gọi `notify.*` (`src/components/patterns/notify.ts`), không gọi `sonner` trực tiếp.
- **Kéo thả**: chỉ `categories/components/sortable-level.tsx` và `products/components/sortable-images.tsx` được import
  `@dnd-kit/*` (ESLint chặn nơi khác); thứ tự mới tính bằng hàm pure, không dùng helper `move` của thư viện.
- **Vùng bấm** (DESIGN.md 2.10): nút icon 24px thêm `hit-area-24` (≥ 32px chuột, ≥ 44px cảm ứng, không đổi
  bố cục); nút `size="icon"` tự lên 44px khi `pointer: coarse`.
- **Bảo mật**: không secret trong code hay `VITE_*` (lộ ra trình duyệt); không `dangerouslySetInnerHTML`
  với dữ liệu API; interceptor không log header/body.
- **Git**: mọi thay đổi vào `main` qua PR, chỉ Rebase and merge → mỗi commit phải build/lint/test xanh
  (CI `.github/workflows/ci.yml` chạy lint, format:check, typecheck, test, build).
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
- `cn` (`src/lib/utils.ts`) phải biết token tự đặt: thiếu thì `cn("text-body", "text-ink")` âm thầm bỏ
  mất cỡ chữ. Thêm token cỡ chữ / bo góc / bóng ở `index.css` → thêm tên vào `createCn` và test.
  Luôn import `cn` từ `@/lib/utils` (ESLint chặn import thẳng gói `cn`).
- `typecheck` phải là `tsc -b`: `tsc --noEmit` với `tsconfig.json` gốc (`files: []`) không kiểm file nào.
- MSW 3: tuỳ chọn là `onUnhandledFrame` (không còn `onUnhandledRequest` — tên cũ bị bỏ qua im lặng).
- jsdom áp CORS như trình duyệt: trang test đặt cùng origin với API giả (`http://api.test`, xem
  `vite.config.ts`). Dev (proxy `/api`) và production đều gọi API cùng origin, production phải HTTPS: cookie
  `admin_refresh` và header `X-Requested-With` dựa vào điều này, không cấu hình CORS.
- Test trang trong khung phải có phiên: dùng `renderWithAuth` + `fakeAuthServer({ signedIn: true })`
  (`src/features/auth/test/`); thiếu phiên thì `RequireAuth` đưa về trang đăng nhập.
- Ô đang `disabled` không nhận focus: báo lỗi sau khi gửi thì đặt focus trong effect, khi form đã mở khoá.
- Chữ vừa ẩn ở màn hình hẹp vừa cắt "…": `max-lg:sr-only truncate`, không dùng `lg:not-sr-only` (ghi đè
  `truncate`). jsdom không bắt được lỗi bố cục → xem thật trên trình duyệt.
- Tailwind 4: `outline-none` đi cùng `focus-visible:outline-2` tắt luôn viền focus (đặt `--tw-outline-style: none`).
  Viền bằng `outline-*` thì bỏ `outline-none`; chỉ dùng `outline-none` khi viền làm bằng `ring-*`
  (`src/test/focus-outline.test.ts` chặn).
- `axios` ghim đúng bản (không `^`); nâng bản thì kiểm changelog và `npm audit signatures`. Cũng ghim:
  `@dnd-kit/react`, `@dnd-kit/dom` (bản 0.x, API còn đổi), `sonner`.
- Prettier chỉ định dạng `**/*.{ts,tsx}`: không chạy `prettier --write` lên file `.js` (vd.
  `eslint.config.js` dùng nháy đơn) — sẽ đổi kiểu cả file.
- sonner giữ toast trong store toàn cục và phát lại cho `Toaster` mới → `src/test/setup.ts` gọi
  `toast.dismiss()` sau mỗi test.
- Radix modal (sheet, dialog) mở: nội dung phía sau bị `aria-hidden` → test tìm phần tử sau modal với
  `{ hidden: true }`; `body` bị `pointer-events: none` → toast có `pointerEvents: auto` và sheet bỏ qua
  tương tác trong `[data-sonner-toaster]`, nếu không nút "Thử lại" trên toast không bấm được.
- jsdom thiếu `ResizeObserver` (Radix Switch cần) → stub trong `src/test/setup.ts`.
- TanStack Query: callback truyền vào `mutate(vars, { onSuccess })` chỉ chạy cho lượt gọi cuối → thao tác
  có thể gọi chồng (ẩn/hiện, sắp xếp, xoá) dùng `mutateAsync().then(...)`.
- Test chờ trạng thái "đang gửi": giữ phản hồi MSW bằng promise do test thả (vd. `holdOrder`), không dùng
  `delay` ngắn — chạy cả bộ máy bận sẽ đua.
- Bảng 500 dòng kéo được: jsdom dựng mất vài giây → test đó nâng `timeout`; hiệu năng thật (SC-002) đo
  trên Chrome (Performance, CPU 4× chậm), không suy từ thời gian test.
- Hộp mở bằng state (không có `Trigger`): Radix không trả focus về nơi mở → `useReturnFocus` trong `components/ui` lo việc này;
  hộp mới dựng từ Radix phải dùng nó.
- `networkMode: "always"` ở `query-client.ts`: mặc định của TanStack Query treo request khi mất mạng rồi tự gửi khi có mạng lại.
- Sự kiện `submit` của React nổi qua portal: hộp thoại có `<form>` phải đặt ngoài `<form>` của trang.
- `DropdownMenuItem` không dùng `asChild` (bọc nội dung trong `span`): điều hướng bằng `onSelect` + `useNavigate`.
- Bộ lọc trên đường dẫn: tính từ bộ lọc vừa yêu cầu, không từ `params` của lần vẽ trước (react-router vẽ lại sau khi URL đổi).
- Tiêu đề và nút, bảng nhiều cột: xem thật ở 375, 768, 1024px với tên dài. Đo `scrollWidth` của trang không thấy phần tử đè nhau
  hay cột bị đẩy vào vùng cuộn.
- Chờ phần tử trong test tối đa 4 giây (`asyncUtilTimeout`), mỗi test 15 giây: đừng hạ, máy bận sẽ đỏ oan.
- `<input type="date">` báo cả năm đang gõ dở (`0002-12-25`): giữ chữ trong state riêng, chỉ đưa ra ngoài khi là ngày dùng được.
- `msw-server.ts` có sẵn handler số đơn chờ (0 đơn) vì thanh bên của mọi trang đều gọi; test cần số khác thì dùng `fakeOrderServer`.
- Chạy chuỗi kiểm tra bằng `&&`, không dùng `;` — lỗi ở giữa phải dừng trước khi commit.
