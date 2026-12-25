---
version: 1.1
name: grocery-design
description: >
  Hệ thiết kế của Tạp hoá Online. Lõi thương hiệu (màu, chữ, hình khối, trạng thái) dùng chung cho
  grocery-cms và grocery-storefront. Phong cách CMS lấy từ "light/transactional track" của Shopify
  (docs/design-ref/shopify.md), bỏ hẳn track nền đen điện ảnh, thêm bảng, cây danh mục, lỗi form,
  xử lý 409/422 và trạng thái tải.

colors:
  # Thương hiệu: xanh "lá dong", hạ tông từ aloe/pistachio của Shopify cho chữ trắng đọc rõ
  brand-50:  "#EDFAF1"   # nền hover, nền dòng danh mục gốc
  brand-100: "#D4F9E0"   # = pistachio-10 của Shopify: nền dòng được chọn, dải nhấn
  brand-200: "#C1FBD4"   # = aloe-10 của Shopify: chip nhấn, nút phụ nổi bật (chữ brand-900)
  brand-300: "#86D3A4"   # "gân lá" trong cây danh mục (trang trí, không chứa chữ)
  brand-600: "#166B40"   # MÀU CHÍNH: nút, link, vòng focus. Trắng trên nền này 6.54:1
  brand-700: "#125A36"   # hover của nút chính (8.26:1)
  brand-800: "#0E4A2C"   # nhấn giữ; chữ trên nền brand-50/100/200 (≥ 8.8:1)
  # Trung tính: thang zinc giống shade ladder của Shopify
  ink:        "#18181B"  # chữ chính (17.7:1)
  ink-2:      "#52525B"  # chữ phụ, nhãn cột (7.7:1)
  ink-3:      "#71717A"  # chữ gợi ý, placeholder (4.8:1) — không dùng dưới 12px
  border-input: "#8A8A93" # viền ô nhập (3.4:1, đạt WCAG 1.4.11)
  hairline:   "#E4E4E7"  # đường kẻ bảng, viền thẻ (trang trí)
  surface-2:  "#F4F4F5"  # nền phụ: header bảng, skeleton, chip trung tính
  canvas:     "#FFFFFF"  # nền CMS
  # Trạng thái — mỗi cặp: nền nhạt / chữ đậm; strong dùng cho viền, icon, nút nguy hiểm
  success-bg: "#EDFAF1"
  success-fg: "#0E4A2C"
  success-strong: "#166B40"
  warning-bg: "#FEF0C7"
  warning-fg: "#93370D"
  warning-strong: "#B54708"
  danger-bg:  "#FEF3F2"
  danger-fg:  "#912018"
  danger-strong: "#B42318"  # nút Xoá, viền ô lỗi (6.57:1)
  info-bg:    "#EFF4FF"
  info-fg:    "#1849A9"
  info-strong: "#175CD3"
  neutral-bg: "#F4F4F5"
  neutral-fg: "#3F3F46"

typography:
  # Một họ chữ duy nhất: Inter Variable, nạp subset vietnamese + latin
  page-title:    { fontFamily: "Inter Variable", fontSize: 24px, fontWeight: 600, lineHeight: 1.33, letterSpacing: -0.24px }
  section-title: { fontFamily: "Inter Variable", fontSize: 18px, fontWeight: 600, lineHeight: 1.44 }
  body:          { fontFamily: "Inter Variable", fontSize: 14px, fontWeight: 420, lineHeight: 1.43 }
  body-strong:   { fontFamily: "Inter Variable", fontSize: 14px, fontWeight: 550, lineHeight: 1.43 }
  input:         { fontFamily: "Inter Variable", fontSize: 14px, fontWeight: 420, lineHeight: 1.43 }
  caption:       { fontFamily: "Inter Variable", fontSize: 13px, fontWeight: 450, lineHeight: 1.54 }
  table-head:    { fontFamily: "Inter Variable", fontSize: 13px, fontWeight: 550, lineHeight: 1.54 }
  # storefront dùng thêm (không dùng trong CMS)
  display:       { fontFamily: "Inter Variable", fontSize: 40px, fontWeight: 650, lineHeight: 1.2, letterSpacing: -0.8px }
  body-lg:       { fontFamily: "Inter Variable", fontSize: 16px, fontWeight: 420, lineHeight: 1.5 }

rounded:
  sm: 6px      # checkbox, chip vuông, skeleton
  md: 8px      # ô nhập, select, tooltip
  lg: 12px     # khung bảng, thẻ, sheet/dialog
  pill: 9999px # MỌI nút có chữ, badge trạng thái

spacing: { 1: 4px, 2: 8px, 3: 12px, 4: 16px, 5: 20px, 6: 24px, 8: 32px, 12: 48px }

elevation:
  0: none                                         # mặc định: bảng, thẻ chỉ có hairline
  popover: "0 4px 12px rgba(24,24,27,0.08), 0 0 0 1px rgba(24,24,27,0.06)"
  overlay: "0 25px 50px -12px rgba(24,24,27,0.25)" # sheet, dialog (level 4 của Shopify)
---

# DESIGN.md — Tạp hoá Online

> Trạng thái: **đã duyệt 2026-12-22** (v1.1 — bổ sung quyết định 8–14 ở Phần 6 khi viết spec
> `001-category-management`). Token đã chuyển vào code:
> giá trị ở `src/styles/tokens.css`, class Tailwind ở `src/index.css`, biến thể nút/badge/ô nhập ở
> `src/components/ui`.

Đối tượng: quản trị viên cửa hàng tạp hoá (thường 1–3 người, dùng máy tính để bàn), mỗi ngày vào
sắp xếp danh mục, thêm hàng, ẩn hiện. Việc chính của CMS: **sửa đúng, nhanh, không mất dữ liệu khi
hai người cùng sửa**. Nên CMS chọn sự rõ ràng và mật độ vừa phải hơn là gây ấn tượng.

---

## Phần 1 — Lõi thương hiệu (dùng chung CMS và storefront)

### 1.1 Màu thương hiệu: xanh lá dong

Shopify dùng aloe `#C1FBD4` và pistachio `#D4F9E0` làm **nền**, không bao giờ để chữ lên đó dưới
dạng nút đặc. Tạp hoá cần một màu xanh **đặc** cho nút "Lưu", "Thêm vào giỏ" với chữ trắng, nên
giữ nguyên hai màu đó làm sắc nhạt và thêm một màu đậm cùng họ:

| Token | Hex | Dùng cho | Tương phản |
|---|---|---|---|
| `brand-600` | `#166B40` | Nút chính, link, vòng focus, icon trạng thái "đang hiển thị" | trắng 6.54:1 |
| `brand-700` | `#125A36` | Hover nút chính | trắng 8.26:1 |
| `brand-800` | `#0E4A2C` | Nhấn giữ; chữ trên nền xanh nhạt | trên brand-100 9.06:1 |
| `brand-200` | `#C1FBD4` | Aloe: chip nổi bật, nút phụ nhấn mạnh (chữ `brand-800`) | — |
| `brand-100` | `#D4F9E0` | Pistachio: dòng đang chọn trong bảng | — |
| `brand-50` | `#EDFAF1` | Hover dòng, nền dòng danh mục gốc | — |
| `brand-300` | `#86D3A4` | "Gân lá" nối danh mục con trong cây (chỉ trang trí) | 1.77:1 — không chứa chữ |

Tên gợi nhớ "lá dong": màu lá gói bánh chưng — quen với người Việt, đậm, không neon. Tránh xanh
"acid" sáng (dễ thành công nghệ/fintech) và xanh ngả teal (dễ thành y tế).

Quy tắc:
- Xanh đặc chỉ dành cho **một** hành động chính mỗi vùng màn hình. Hành động khác dùng nút viền hoặc nút chữ.
- Sắc nhạt (50/100/200) là **nền**, chữ trên đó luôn `brand-800` hoặc `ink`, không bao giờ trắng.
- Không dùng gradient. Không dùng xanh làm màu chữ thân bài (chỉ link và trạng thái).

### 1.2 Trung tính

Dùng thang zinc như shade ladder của Shopify, nhưng chữ chính là `#18181B` thay vì đen tuyền: bảng
dày chữ đen thuần trên trắng gây chói. `ink-3` (`#71717A`) chỉ cho placeholder và gợi ý ≥ 13px.
Viền ô nhập dùng `#8A8A93` (3.42:1) để đạt yêu cầu tương phản thành phần không phải chữ; hairline
`#E4E4E7` chỉ dùng cho đường kẻ bảng và viền thẻ.

### 1.3 Màu trạng thái

| Trạng thái | Nền | Chữ | Đậm (viền/icon/nút) | Dùng cho |
|---|---|---|---|---|
| success | `#EDFAF1` | `#0E4A2C` | `#166B40` | Badge "Đang hiển thị", toast "Đã lưu" |
| warning | `#FEF0C7` | `#93370D` | `#B54708` | "Ẩn theo danh mục cha", sắp chạm giới hạn |
| danger | `#FEF3F2` | `#912018` | `#B42318` | Lỗi form, nút Xoá, banner lỗi |
| info | `#EFF4FF` | `#1849A9` | `#175CD3` | Banner xung đột phiên bản (409), thông tin trung tính cần chú ý |
| neutral | `#F4F4F5` | `#3F3F46` | `#52525B` | Badge "Đang ẩn" |

Mọi cặp chữ/nền ≥ 6:1. Trạng thái **luôn đi kèm chữ hoặc icon**, không chỉ dựa vào màu.
Success trùng họ màu với thương hiệu — chủ ý: "đang bán được" chính là trạng thái thương hiệu.

### 1.4 Chữ: Inter Variable có tiếng Việt

- Gói: `@fontsource-variable/inter` (thay `@fontsource-variable/geist` mặc định của shadcn — Geist
  cũng có subset tiếng Việt, nhưng chọn Inter để lõi thương hiệu dùng chung với storefront và khớp tài
  liệu tham khảo). CSS của gói khai báo `unicode-range` nên trình duyệt chỉ tải subset trang thật sự
  dùng (giao diện tiếng Việt: `latin` + `vietnamese`). Đã cài; `src/index.css` dùng `'Inter Variable'`.
- Một họ chữ cho mọi vai trò; phân cấp bằng cỡ và độ đậm (420 / 450 / 550 / 600), không thêm họ chữ thứ hai.
- **Không bật `ss03`** như Shopify: chưa kiểm chứng với dấu chồng (ễ, ậ, ượ). Chỉ bật
  `font-feature-settings: "tnum"` cho cột số (thứ tự, số đếm, thời gian) để số thẳng hàng.
- Line-height tối thiểu 1.25 cho mọi cỡ: dấu chồng tiếng Việt bị cắt nếu đặt 1.0 như display của Shopify.
- Không viết hoa toàn bộ cho nhãn, không eyebrow chữ hoa phía trên tiêu đề (Shopify có, ta bỏ).
  Viết hoa đầu câu cho mọi nút, tiêu đề, nhãn: "Thêm danh mục", không "Thêm Danh Mục".

Thang chữ CMS (base 14px vì bảng dày): `page-title` 24/32 · `section-title` 18/26 · `body` 14/20 ·
`caption` 13/20 · `table-head` 13/20 đậm 550. Storefront dùng base 16px và có thêm `display`.

### 1.5 Hình khối

- **Nút có chữ luôn bo tròn hẳn (pill)** — giữ từ Shopify, là dấu hiệu nhận diện chung CMS và storefront.
  Nút chỉ có icon: vuông bo 8px, 32×32.
- Ô nhập, select: bo 8px. Khung bảng, thẻ, sheet, dialog: bo 12px.
- Bảng và thẻ **không đổ bóng**, chỉ có hairline. Bóng chỉ cho lớp nổi (popover, sheet, dialog).

### 1.6 Giọng văn

- Động từ cụ thể, câu ngắn, giọng hệ thống không xưng "chúng tôi", không xin lỗi.
- Một hành động giữ một tên xuyên suốt: nút "Lưu thay đổi" → toast "Đã lưu thay đổi".
- Lỗi nói rõ chuyện gì xảy ra **và** làm gì tiếp: "Tên này đã có ở danh mục khác. Đổi tên để tiếp tục."
- Gọi theo ngôn ngữ người dùng: "đường dẫn" (không "slug"), "hiển thị với khách" (không "visible").

---

## Phần 2 — Phong cách CMS

### 2.1 Lấy gì, bỏ gì từ Shopify

| Lấy | Bỏ | Bổ sung |
|---|---|---|
| Nền sáng, hairline `#E4E4E7`, thang zinc | Track nền đen, ảnh tràn viền, display 96px nét mảnh | Bảng dữ liệu, cây danh mục 2 cấp |
| Nút pill, aloe/pistachio làm nền nhấn | Eyebrow chữ hoa, `ss03`, Neue Haas Grotesk | Lỗi form theo trường, banner 409/422 |
| Inter cho UI, khoảng trắng 48px giữa vùng | Khoảng trắng 128–192px kiểu tạp chí | Skeleton, trạng thái rỗng, trạng thái lưu |
| Bóng level 4 cho lớp nổi | Bóng xếp chồng level 3 cho thẻ | Vòng focus xanh 2px |

### 2.2 Khung trang

```
┌──────────────┬──────────────────────────────────────────────────────────────┐
│ Tạp hoá CMS  │  Danh mục                                 [ + Thêm danh mục ]│
│              │  42 / 500 danh mục · 3 đang ẩn                               │
│ ▸ Danh mục   │ ┌──────────────────────────────────────────────────────────┐ │
│   Sản phẩm   │ │   Tên                    Đường dẫn    Hiển thị   Cập nhật│ │
│   Đơn hàng   │ ├──────────────────────────────────────────────────────────┤ │
│              │ │ ⠿ ▾ Đồ uống  (3/50)      /do-uong     ● Đang…   09:30   ⋯│ │
│              │ │ ⠿   ├ Nước ngọt          /nuoc-ngot   ● Đang…   08:10   ⋯│ │
│              │ │ ⠿   ├ Bia                /bia         ○ Đang ẩn 22/12   ⋯│ │
│              │ │ ⠿   └ Sữa                /sua         ● Đang…   21/12   ⋯│ │
│              │ │ ⠿ ▸ Gia vị   (0/50)      /gia-vi      ○ Đang ẩn 20/12   ⋯│ │
│              │ └──────────────────────────────────────────────────────────┘ │
│              │                                                              │
└──────────────┴──────────────────────────────────────────────────────────────┘
 sidebar 240px     nội dung căn trái, rộng tối đa 1200px, đệm 32px
```

- Mục thanh bên: Tổng quan, Danh mục (icon `FolderTree`), Sản phẩm (icon `Package`), Đơn hàng (icon `ShoppingBag`, kèm số đơn chờ xác nhận).
- Thanh bên trắng, mục đang chọn nền `brand-50` + chữ `brand-800` + vạch trái 3px `brand-600`.
- Tiêu đề trang căn trái; nút chính đặt phải cùng hàng, màn hình hẹp không đủ chỗ thì xuống hàng dưới. Dòng tóm tắt dưới tiêu đề nói số lượng so với giới hạn (500).
- Mọi nội dung căn trái. Cột số/thời gian căn phải.
- Desktop-first (≥ 1024px). Dưới 1024px: thanh bên thu thành icon; dưới 768px: bảng chuyển thành danh sách
  thẻ một cột, ẩn cột "Đường dẫn" và "Cập nhật".

### 2.3 Thành phần cơ bản

**Nút** (cao 36px, đệm ngang 16px, chữ `body-strong`, pill):

| Biến thể | Nền | Chữ | Viền | Khi nào |
|---|---|---|---|---|
| primary | `brand-600` → hover `brand-700` → nhấn `brand-800` | trắng | — | Một hành động chính mỗi vùng |
| secondary | trắng → hover `surface-2` | `ink` | `border-input` | "Huỷ", "Tải bản mới" |
| ghost | trong suốt → hover `surface-2` | `ink-2` | — | Hành động trong dòng |
| destructive | `danger-strong` | trắng | — | Chỉ trong dialog xác nhận xoá |

Trạng thái chung: focus = vòng 2px `brand-600` cách 2px; disabled = độ mờ 50% + `cursor-not-allowed`
+ tooltip giải thích **vì sao** bị khoá; đang chạy = spinner 16px thay icon trái, **giữ nguyên độ rộng**,
chữ đổi sang thể tiếp diễn ("Đang lưu…").

**Ô nhập**: cao 36px, bo 8px, viền `border-input`, focus viền `brand-600` + vòng 2px `brand-600`/25%.
Nhãn ở trên, 13px đậm 550. Gợi ý ở dưới, `caption` màu `ink-2`. Bộ đếm ký tự góc phải dưới
("12/100") — đếm theo đơn vị UTF-16 sau chuẩn hoá giống backend.

**Badge trạng thái**: pill, cao 22px, chấm tròn 6px + chữ 13px. "Đang hiển thị" (success),
"Đang ẩn" (neutral), "Ẩn theo danh mục cha" (warning).

### 2.4 Bảng

- Khung bo 12px, viền hairline, không bóng. Header nền `surface-2`, chữ `table-head` màu `ink-2`, dính khi cuộn.
- Dòng cao 44px, kẻ ngang hairline, không kẻ dọc, không sọc ngựa vằn.
- Hover dòng: nền `brand-50`. Dòng đang mở trong sheet: nền `brand-100`.
- Hành động trong dòng: nút `⋯` (ghost icon) mở menu, chia nhóm bằng đường kẻ:
  1. "Sửa", "Thêm danh mục con" (chỉ dòng gốc; khoá khi đủ 50 con)
  2. "Chuyển lên", "Chuyển xuống" (khoá ở đầu/cuối cấp, kèm lý do)
  3. "Ẩn với khách"/"Hiện với khách"
  4. "Xoá" (chữ `danger-fg`; khoá khi còn con)

  Bấm vào tên cũng mở sheet sửa. Mục bị khoá vẫn hiện trong menu, có lý do ngay dưới nhãn (không chỉ tooltip,
  vì thiết bị cảm ứng không có hover).
- Cột thời gian: hôm nay hiện giờ "09:30", trước đó hiện "22/12", tooltip hiện đầy đủ giờ địa phương.

### 2.5 Cây danh mục — điểm nhấn duy nhất của CMS

Đây là chỗ duy nhất CMS "nói giọng thương hiệu"; mọi thứ khác giữ yên lặng.

```
⠿ ▾  Đồ uống                 3/50     ← dòng gốc: nền brand-50, chữ đậm 550
⠿    ┃─ Nước ngọt                     ← dòng con: nền trắng, thụt 28px
⠿    ┃─ Bia                           ← "gân lá": đường dọc 2px brand-300,
⠿    ┗─ Sữa                              nhánh ngang 12px bo góc 6px
⠿ ▸  Gia vị                  0/50
```

- **Gân lá**: danh mục con nối vào gốc bằng đường 2px `brand-300` bo góc ở nhánh cuối — gợi gân lá,
  đồng thời nói rõ cấu trúc 2 cấp. Không vẽ gân khi gốc đang thu gọn.
- Dòng gốc nền `brand-50` để quét nhanh các nhóm lớn; bộ đếm "3/50" màu `ink-2`, chuyển warning khi ≥ 45/50.
- Mở/thu gọn bằng nút ▸/▾ (aria-expanded); mặc định mở tất cả (tối đa 500 dòng, chưa cần ảo hoá).
- **Sắp xếp**: tay nắm ⠿ chỉ kéo được **trong cùng cấp** (khớp `PUT /order` theo từng cấp). Kéo sang
  cấp khác bị chặn, con trỏ báo không thả được; đổi cha thì dùng trường "Danh mục cha" trong form.
  - Bàn phím: focus tay nắm → Space để nhấc → ↑/↓ di chuyển → Space thả, Esc huỷ. Thông báo qua
    `aria-live`: "Đã chuyển Bia lên vị trí 1 trong Đồ uống".
  - Thả là lưu ngay (cập nhật lạc quan); thanh mảnh 2px `brand-600` chạy trên đầu bảng khi đang gửi.
    Thất bại → trả về thứ tự cũ, xem 2.7. Thành công → tải lại cây nền để hiện thứ tự thật (lượt sau thắng).
  - **Không cần kéo** (WCAG 2.2 tiêu chí 2.5.7): "Chuyển lên"/"Chuyển xuống" trong menu `⋯` làm cùng việc,
    lưu cùng cách. Dưới 768px hoặc thiết bị cảm ứng (`pointer: coarse`) ẩn tay nắm ⠿, chỉ còn menu.
  - v1 không có tìm kiếm/lọc trên cây (Phần 6, quyết định 5) nên kéo thả luôn bật.
- Danh mục con có `visible: true` nhưng cha ẩn: badge warning "Ẩn theo danh mục cha", tooltip
  "Khách không thấy vì Đồ uống đang ẩn".

### 2.6 Form tạo / sửa (sheet bên phải)

Mở dạng sheet rộng 480px từ phải để cây vẫn thấy được phía sau. Tạo mới và sửa dùng chung form.

```
┌ Sửa danh mục ───────────────────────── ✕ ┐
│ [banner lỗi cấp form nếu có]             │
│ Tên *                                    │
│ [Nước ngọt                          ]    │
│                                 9/100    │
│ Danh mục cha                             │
│ [Đồ uống                           ▾]    │  ← "Không có (danh mục gốc)" ở đầu;
│                                          │    gốc đã đủ 50 con: mờ + "đã đủ 50"
│ Mô tả                                    │
│ [                                   ]    │
│                                 0/500    │
│ Hiển thị với khách          [●──] Bật    │  ← chỉ khi sửa
│ Đường dẫn: /nuoc-ngot (không đổi khi đổi tên)
├──────────────────────────────────────────┤
│                 [ Huỷ ]  [ Lưu thay đổi ]│
└──────────────────────────────────────────┘
```

- Mô tả là ô nhiều dòng (cao 3 dòng, tự giãn tới 8 dòng), giữ xuống dòng. Bộ đếm mô tả đếm sau NFC + cắt
  khoảng trắng đầu cuối (không gộp khoảng trắng bên trong); bộ đếm tên đếm sau NFC + cắt + gộp.
- Mở từ "Thêm danh mục con": tiêu đề "Thêm danh mục con", trường cha điền sẵn (vẫn đổi được).
- Lưu thành công luôn đóng sheet (v1 không có "Lưu và thêm tiếp").
- Danh mục đang có con: trường "Danh mục cha" khoá, gợi ý "Danh mục đang có 3 danh mục con nên
  phải là danh mục gốc".
- Kiểm tra phía client trước khi gửi (bắt buộc, độ dài) và hiển thị khi rời ô hoặc khi bấm lưu;
  backend vẫn là nguồn chân lý.
- Đóng sheet khi có thay đổi chưa lưu → hỏi "Bỏ thay đổi chưa lưu?".
- Tắt "Hiển thị với khách" của **danh mục gốc còn danh mục con đang hiện** → hỏi xác nhận trước khi lưu
  (dialog: "Ẩn Đồ uống với khách?" · "3 danh mục con bên trong cũng sẽ không hiện với khách." · nút
  "Huỷ" + "Ẩn danh mục"). Áp dụng cả khi ẩn từ menu `⋯` trong dòng. Ẩn danh mục con, hoặc gốc không có
  con đang hiện → không hỏi.
- Thành công: đóng sheet, toast "Đã lưu thay đổi" / "Đã thêm danh mục", dòng vừa sửa nháy nền
  `brand-100` 1 lần (600ms, tắt khi `prefers-reduced-motion`).

### 2.7 Lỗi: ánh xạ `code` → cách hiển thị

Rẽ nhánh theo `code`, **không** theo `detail`. Bốn cách hiển thị:

- **Lỗi trường**: viền ô `danger-strong`, icon + chữ `danger-fg` ngay dưới ô, `aria-invalid` +
  `aria-describedby`; focus nhảy về ô lỗi đầu tiên.
- **Banner form**: khối bo 8px trong sheet/dialog, nền theo trạng thái, icon bên trái, nút hành động bên phải.
- **Toast**: góc dưới phải, tự tắt sau 6s trừ toast lỗi (chờ đóng tay).
- **Mã tra cứu**: mọi banner/toast lỗi không phải lỗi trường đều có dòng nhỏ "Mã tra cứu: 4f1c…" + nút
  sao chép (lấy từ `traceId`).

| `code` (HTTP) | Thao tác | Hiển thị | Câu chữ đề xuất |
|---|---|---|---|
| `VALIDATION_FAILED` (400) | mọi form | Lỗi trường theo `errors[].field`; trường không có trên form → banner danger | Dùng `message` từ server nếu có, không thì câu theo `reason` |
| `CATEGORY_NAME_DUPLICATED` (409) | tạo, sửa | Lỗi trường "Tên" | "Tên này đã có ở một danh mục khác. Đổi tên để tiếp tục." |
| `CATEGORY_VERSION_CONFLICT` (409) | sửa | Banner **info** đầu sheet, giữ nguyên dữ liệu đang nhập cho tới khi bấm nút | "Danh mục này vừa được người khác thay đổi." · nút "Tải bản mới nhất" (thay toàn bộ giá trị form bằng bản mới, liệt kê các trường đã khác so với bản đang nhập). v1 không gộp từng trường |
| `CATEGORY_VERSION_CONFLICT` (409) | ẩn/hiện từ menu dòng | **Không tự gửi lại.** Toast info + tải lại cây + dòng nháy `brand-100`. Nếu bản mới đã đúng trạng thái muốn → toast success thay vì info | "Bia vừa được người khác thay đổi. Kiểm tra lại rồi thao tác lần nữa." / "Bia đã được ẩn." |
| `CATEGORY_IN_USE` (409) | xoá | Banner danger trong dialog xoá, nút Xoá bị khoá | "Còn danh mục con hoặc sản phẩm bên trong. Chuyển hoặc xoá chúng trước." |
| `CATEGORY_PARENT_NOT_FOUND` (422) | tạo, sửa | Lỗi trường "Danh mục cha" + tải lại cây | "Danh mục cha này không còn nữa. Chọn danh mục khác." |
| `CATEGORY_INVALID_PARENT` (422) | tạo, sửa | Lỗi trường "Danh mục cha" + tải lại cây (cha có thể vừa thành danh mục con) | "Chỉ chọn được danh mục gốc làm danh mục cha." |
| `CATEGORY_LIMIT_REACHED` (422) | tạo, sửa | Banner warning + tải lại cây (bộ đếm cập nhật) | "Đã đạt giới hạn số danh mục (tối đa 500 danh mục, 50 danh mục con mỗi danh mục gốc). Xoá bớt hoặc chọn danh mục cha khác." — không dùng số trong `detail` vì CMS không đọc `detail` |
| `CATEGORY_ORDER_INVALID` (422) | sắp xếp | Toast danger, trả thứ tự cũ, tải lại cây | "Danh sách vừa thay đổi nên chưa sắp xếp được. Đã tải lại, hãy thử lại." |
| `CATEGORY_NOT_FOUND` (404) | sửa, xoá | Banner danger thay nội dung sheet + tải lại cây | "Danh mục này đã bị xoá." · nút "Đóng" |
| Mạng / 5xx / không phải problem+json | mọi thao tác | Toast danger, giữ dữ liệu form | "Chưa lưu được do lỗi kết nối. Thử lại sau ít phút." · nút "Thử lại" |

Phòng trước thay vì chỉ báo lỗi: khoá nút Xoá khi còn con (tooltip giải thích), làm mờ lựa chọn cha
đã đủ 50 con, khoá "Thêm danh mục" khi đủ 500 — nhưng vẫn xử lý đủ mã lỗi vì dữ liệu có thể đổi giữa chừng.

### 2.8 Xoá

Dialog bo 12px, bóng overlay: tiêu đề "Xoá danh mục Bia?", thân "Xoá vĩnh viễn, không khôi phục được."
Nút "Huỷ" (secondary, nhận focus mặc định) + "Xoá danh mục" (destructive). Thành công → toast "Đã xoá danh mục".

### 2.9 Trạng thái tải, rỗng, không tải được

| Tình huống | Hiển thị |
|---|---|
| Lần đầu tải cây | Skeleton đúng hình bảng: 8 dòng, xen kẽ dòng gốc/dòng con thụt lề, khối `surface-2` bo 6px. Không spinner toàn trang. Tôn trọng `prefers-reduced-motion` (tắt hiệu ứng lấp lánh). |
| Tải lại nền (sau khi lưu, sau xung đột) | Giữ dữ liệu cũ, thanh 2px `brand-600` trên đầu bảng. |
| Mở sheet sửa | Dùng dữ liệu từ cây ngay; nếu cần gọi chi tiết thì skeleton các ô trong sheet. |
| Đang gửi | Nút chính spinner + "Đang lưu…", khoá form, các nút khác vẫn bấm được trừ "Lưu". |
| Chưa có danh mục | Giữa vùng bảng: "Chưa có danh mục nào" + "Tạo danh mục đầu tiên để khách bắt đầu tìm hàng theo nhóm." + nút primary "Thêm danh mục". |
| Không tải được cây | Thay bảng bằng khối danger nhạt: "Chưa tải được danh sách danh mục." + "Thử lại" + mã tra cứu. |

### 2.10 Chất lượng nền (không cần nói ra trên UI)

Focus nhìn thấy được ở mọi phần tử tương tác; toàn bộ thao tác (gồm sắp xếp) làm được bằng bàn phím;
vùng bấm ≥ 32×32 (desktop), ≥ 44×44 (màn hình cảm ứng); tương phản chữ ≥ 4.5:1; chuyển động chỉ khi
phản hồi thao tác và tắt khi `prefers-reduced-motion`. CMS v1 chỉ làm giao diện sáng.

### 2.11 Đăng nhập và tài khoản

Không thêm token mới. Mọi màn hình dưới đây dùng lại nút, ô nhập, banner, toast, mã tra cứu ở 2.3 và 2.7.

**Trang đăng nhập** (`/login`, ngoài khung trang — không thanh bên):

```
            ┌────────────────────────────────────┐
            │ Tạp hoá CMS                        │  ← caption, ink-2
            │ Đăng nhập                          │  ← page-title
            │                                    │
            │ [banner info/success/danger/warn]  │  ← chỉ khi có
            │ Email                              │
            │ [                              ]   │
            │ Mật khẩu                           │
            │ [                         ] [👁]   │  ← nút hiện/ẩn trong ô
            │                                    │
            │ [          Đăng nhập          ]    │  ← primary, rộng hết form
            └────────────────────────────────────┘
       nền surface-2 toàn trang; thẻ trắng rộng 400px, bo 12px, hairline, không bóng,
       đệm 32px, căn giữa ngang, cách đỉnh 15vh; dưới 480px thẻ tràn hết chiều ngang
```

- Focus vào ô Email khi mở trang. Enter gửi form. Không có "Quên mật khẩu", "Ghi nhớ đăng nhập", đăng ký.
- Banner trên form: hết phiên → info "Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục."; vừa đăng
  xuất → success "Đã đăng xuất."; sai thông tin → danger; tạm khoá → warning có giờ thử lại "Thử lại lúc
  15:30" (giờ Việt Nam, **không đếm ngược**), nút "Đăng nhập" khoá tới giờ đó rồi tự mở.
- Đang gửi: nút spinner + "Đang đăng nhập…", khoá các ô.
- Sai thông tin: xoá ô Mật khẩu và đưa focus vào đó; email giữ nguyên.

**Ô mật khẩu có nút hiện/ẩn**: ô nhập 2.3 thêm nút icon ghost 24px ở mép phải bên trong ô (`hit-area-24`),
icon `Eye`/`EyeOff` màu `ink-2`, nhãn "Hiện mật khẩu"/"Ẩn mật khẩu", `aria-pressed`. Mặc định che; gửi xong
quay về che. Nút là `type="button"`, không gửi form.

**Màn hình chờ khi khôi phục đăng nhập** (mọi đường dẫn, kể cả `/login`): nền trắng, giữa trang tên app
(`section-title`, `ink-2`) + spinner 16px, `role="status"` nhãn "Đang kiểm tra đăng nhập". Không khung trang,
không skeleton. Hiện tối đa vài trăm mili-giây ở mạng bình thường.

**Không kết nối được lúc mở CMS**: nền `surface-2`, thẻ trắng 400px như trang đăng nhập, bên trong khối
danger nhạt (giống "Không tải được cây" ở 2.9): "Chưa kết nối được tới máy chủ." + "Kiểm tra mạng rồi thử
lại." + nút secondary "Thử lại" + mã tra cứu nếu có. Không đưa về trang đăng nhập.

**Khu vực tài khoản** (cuối thanh bên, tách bằng hairline trên):

```
│──────────────│
│ (●) Nguyễn A │  ← nút ghost cao 44px: icon UserRound + tên (body-strong), cắt "…", title đầy đủ
└──────────────┘
   menu mở lên trên: email (caption, ink-2) · ─── · Đổi mật khẩu · Đăng xuất
```

- Tên rỗng → hiện email. Dưới 1024px (thanh bên thu thành icon) chỉ còn icon, `aria-label` là tên.
- "Đăng xuất" không hỏi xác nhận; đang gửi khoá mục. Xong → trang đăng nhập với banner "Đã đăng xuất."
- Dropdown dùng `DropdownMenu` có sẵn (không modal).

**Trang đổi mật khẩu** (`/account/password`, trong khung trang): `PageHeader` "Đổi mật khẩu" + dòng phụ "Đổi
xong, các thiết bị khác đang đăng nhập sẽ bị đăng xuất."; form một cột rộng tối đa 400px căn trái: "Mật khẩu
hiện tại", "Mật khẩu mới" (gợi ý "Từ 8 đến 128 ký tự."), "Nhập lại mật khẩu mới" — mỗi ô có nút hiện/ẩn. Nút
primary "Đổi mật khẩu" (đang gửi: "Đang đổi…"). Thành công → toast success "Đã đổi mật khẩu. Các thiết bị
khác đã bị đăng xuất.", xoá ba ô. Lỗi theo trường dưới đúng ô (2.7); tạm khoá → banner warning có giờ như
trang đăng nhập.

**Lỗi dùng chung ở mọi màn hình** (bổ sung 2.7):

| `code` | Hiển thị | Câu |
|---|---|---|
| `AUTH_FORBIDDEN` (403) | Thao tác: toast danger + mã tra cứu, không "Thử lại". Tải dữ liệu: banner/khối danger + mã tra cứu | "Tài khoản này không có quyền thực hiện thao tác." |
| Hết phiên giữa chừng | Không toast; chuyển sang trang đăng nhập với banner hết phiên; dữ liệu form chưa lưu bị bỏ, không hỏi | — |
| Mạng / 5xx / không phải problem+json | Giữ nguyên câu đã duyệt của từng màn hình (2.7, 2.9) | — |

### 2.12 Sản phẩm

Không thêm màu, cỡ chữ hay bo góc mới. Bảng, form, lỗi theo 2.3–2.10; dưới đây chỉ ghi phần khác hoặc thêm.

#### Danh sách (`/products`)

```
Sản phẩm                                                        [ + Thêm sản phẩm ]
57 sản phẩm
[🔍 Tìm theo tên, SKU, mã vạch   ] [ Mọi danh mục ▾ ] [ Bật và tắt hiển thị ▾ ]  Xoá bộ lọc
┌──────────────────────────────────────────────────────────────────────────────────┐
│      Tên                     Danh mục    Giá             Tồn    Hiển thị  Cập nhật │
│ [▣]  Coca-Cola lon 330ml     Nước ngọt   10.000đ / lon    50    ● Đang…   09:30  ⋯ │
│      SP000012                                                                      │
│ [▣]  Bia Sài Gòn lon         Bia         14.000đ / lon  Hết hàng ○ Đang ẩn 22/12 ⋯ │
└──────────────────────────────────────────────────────────────────────────────────┘
1–20 trong 57                                             ‹ Trước   1  [2]  3   Sau ›
```

- Dòng cao 56px (hai dòng chữ; bảng danh mục vẫn 44px). Ảnh 40×40 bo 6px, viền hairline; chưa có ảnh hoặc ảnh lỗi → nền `surface-2` + icon
  `ImageIcon` màu `ink-3`. Tên là liên kết tới trang sửa; SKU `caption`, `ink-2`.
- Giá, tồn, cập nhật căn phải, số thẳng hàng. Tồn 0 → badge warning "Hết hàng".
- Badge hiển thị: success "Đang hiển thị", neutral "Đang ẩn", warning "Ẩn theo danh mục" (tooltip "Khách không thấy vì danh mục Bia đang ẩn").
- Bộ lọc trạng thái: "Bật và tắt hiển thị" / "Đang bật hiển thị" / "Đang tắt hiển thị". Danh mục con thụt vào dưới gốc; danh mục ẩn thêm
  "(đang ẩn)".
- Menu `⋯`: Sửa · Chỉnh tồn kho — Ẩn/Hiện với khách — Xoá.
- Phân trang: nút ghost, trang hiện tại nền `brand-100` + `aria-current`; tối đa 7 ô số, phần giữa thay bằng "…"; ẩn khi chỉ có 1 trang.
- Dưới 1280px: ẩn cột danh mục và cập nhật để menu `⋯` luôn nằm trong khung. Tên sản phẩm và danh mục dài: tối đa hai dòng rồi "…", rê chuột vào tên thấy đủ.
- Dưới 768px: danh sách một cột gồm ảnh, tên, giá, tồn, badge, menu. Bộ lọc xếp dọc.

#### Trang tạo và sửa

```
‹ Quay lại danh sách
Coca-Cola lon 330ml                                   [ Huỷ ] [ Lưu thay đổi ]
┌ Thông tin ─────────────────────────────┐  ┌ Hiển thị với khách ────────────┐
│ Tên *                                  │  │ [●──] Bật                      │
│ Danh mục *             Đơn vị bán *    │  │ Đường dẫn: /coca-cola-lon-330ml│
│ Giá bán *  [ 10.000    đ ]             │  └────────────────────────────────┘
│ SKU                    Mã vạch         │  ┌ Tồn kho ───────────────────────┐
│ Thương hiệu                            │  │ 50      cập nhật 09:30         │
│ Mô tả                                  │  │ [ Chỉnh tồn kho ]              │
└────────────────────────────────────────┘  └────────────────────────────────┘
┌ Ảnh sản phẩm  3/8 ───────────────────────────────────────── [ + Thêm ảnh ] ┐
│ JPEG, PNG hoặc WebP, tối đa 5MB mỗi ảnh.                                   │
│ [ảnh 1: Đại diện ⠿ ⋯] [ảnh 2 ⠿ ⋯] [ảnh 3 ⠿ ⋯]                              │
└────────────────────────────────────────────────────────────────────────────┘
```

- Khối: khung trắng bo 12px, hairline, không bóng, đệm 24px. Hai cột từ 1024px (cột phải 320px), dưới đó một cột.
- Nút lưu chỉ lưu khối Thông tin và Hiển thị. Tồn kho và ảnh lưu ngay, dưới tiêu đề hai khối có dòng "Lưu ngay khi thay đổi".
- Tạo mới: tiêu đề "Thêm sản phẩm", nút "Thêm sản phẩm"; có ô "Tồn ban đầu"; khối Ảnh thay bằng dòng "Thêm ảnh sau khi tạo sản phẩm."
- Dưới đường dẫn (chỉ đọc) có ghi chú "Đường dẫn không đổi khi đổi tên."
- SKU khi tạo có gợi ý "Để trống để hệ thống tự tạo mã."
- Xung đột, đã bị xoá, bỏ thay đổi chưa lưu: như 2.6 và 2.7.

#### Ảnh

- Ô vuông 144px, ảnh `object-contain` trên nền `surface-2`. Ảnh đầu có badge success "Ảnh đại diện".
- Tay nắm ⠿ chỉ có với chuột từ 768px. Menu `⋯`: Đặt làm ảnh đại diện · Chuyển lên trước · Chuyển ra sau — Gỡ ảnh. Mục khoá có lý do.
- Danh sách tệp đang tải nằm dưới lưới: tên tệp, thanh tiến độ 2px `brand-600`, trạng thái bằng chữ, "Thử lại", "Kiểm tra lại" hoặc "Bỏ qua".
- Gỡ ảnh: hộp "Gỡ ảnh này?" · "Ảnh sẽ bị xoá, không khôi phục được." · "Huỷ" (focus) + "Gỡ ảnh".

#### Chỉnh tồn kho

Hộp thoại 400px: "Chỉnh tồn kho" · tên sản phẩm · "Hiện có: 50 lon" · ô "Số tồn mới" · gợi ý "Nhập tổng số đang có, không phải số nhập thêm." ·
"Huỷ" + "Lưu tồn kho". Xung đột: banner info "Số tồn vừa đổi thành 45. Kiểm tra rồi lưu lại."

#### Xoá

"Xoá sản phẩm Coca-Cola lon 330ml?" · "Xoá vĩnh viễn cùng 3 ảnh, không khôi phục được. Còn 50 lon trong kho." · "Muốn tạm ngừng bán, chọn Ẩn với
khách." · "Huỷ" (focus) + "Xoá sản phẩm".

Đã có trong đơn hàng (`PRODUCT_IN_USE`): banner danger trong hộp kèm mã tra cứu, khoá nút "Xoá sản phẩm", không "Thử lại", bỏ câu "Muốn tạm
ngừng bán…". Câu: "Sản phẩm đã có trong đơn hàng nên không xoá được. Muốn ngừng bán, chọn Ẩn với khách."; sản phẩm đang ẩn thì câu sau
là "Sản phẩm đang ẩn, khách không thấy."

### 2.13 Đơn hàng

Không thêm màu, cỡ chữ hay bo góc mới. Phần không nhắc tới thì theo 2.3–2.10 và 2.12.

#### Danh sách (`/orders`)

```
Đơn hàng
128 đơn hàng
[🔍 Tìm mã đơn, số điện thoại, tên] [ Mọi đơn ▾ ] [Từ ngày] [Đến ngày]  Xoá bộ lọc
 Mã đơn       Khách            Tổng tiền   Thanh toán          Trạng thái        Đặt lúc
 DH7K2M9QXW   Nguyễn Văn A     260.000đ    Chuyển khoản        ● Chờ xác nhận    09:30
              0901234567                   Chưa nhận tiền
```

- Bộ lọc: Mọi đơn / Chờ xác nhận / Đã xác nhận / Đang giao / Hoàn thành / Đã huỷ / Cần hoàn tiền. Từ khoá có thể là số điện thoại khách nên
  **không** ghi lên đường dẫn, chỉ giữ trong lịch sử của tab.
- Không có menu `⋯`: danh sách không cho biết thao tác nào làm được, phải mở chi tiết.
- Đơn chuyển khoản đang chờ: "Hạn 15:00 26/12/2026"; quá hạn: "Quá hạn, sắp tự huỷ".
- Dưới 1280px ẩn cột đặt lúc; dưới 1024px bỏ cột thanh toán, đưa tình trạng trả tiền xuống dưới tổng tiền; dưới 768px thành thẻ một cột.

| Trạng thái đơn | Màu | Thanh toán | Chữ |
|---|---|---|---|
| Chờ xác nhận | warning | chưa trả | COD "Thu khi giao", chuyển khoản "Chưa nhận tiền" |
| Đã xác nhận, Đang giao | info | đã trả | "Đã nhận tiền" |
| Hoàn thành | success | đơn huỷ, chưa trả | "Không thu tiền" |
| Đã huỷ | neutral | đã trả lại | "Đã hoàn tiền" |
| Cần hoàn tiền (badge thêm) | danger | | |

#### Chi tiết (`/orders/:orderId`)

- Hai cột từ 1024px (cột phải 320px): trái là món, tiền, lịch sử; phải là người nhận, thanh toán. Tên và giá là của lúc đặt.
- Nút hiện theo `allowedActions`; "Huỷ đơn" là nút viền, thao tác còn lại là nút chính. Mọi thao tác đều hỏi xác nhận vì không quay lại được.
- Trong hộp, nút bỏ qua ghi **"Đóng"**, không ghi "Huỷ", để không nhầm với "Huỷ đơn".
- Cần hoàn tiền: banner warning "Đơn đã huỷ nhưng cửa hàng đang giữ 260.000đ của khách. Chuyển trả rồi ghi nhận."

| Tình huống khi thao tác | Hiển thị |
|---|---|
| Đơn vừa bị đổi (409) | Không tự gửi lại, đọc lại đơn. Đã đúng ý → toast success. Còn làm được → hộp giữ mở, giữ chữ đã gõ, banner info. Không còn làm được → đóng hộp, toast info kèm trạng thái mới |
| Mất kết nối, quá giờ, 5xx | Có thể đã ghi xong nên đọc lại đơn như trên. Còn làm được → banner danger "Chưa thực hiện được". Đọc lại cũng lỗi → "Chưa rõ kết quả" + "Kiểm tra lại", khoá nút chính |
| Không còn đơn | "Không tìm thấy đơn hàng" + quay lại danh sách |

#### Số đơn chờ ở thanh bên

Pill warning cuối mục "Đơn hàng" (dưới 1024px nằm góc icon), tối đa "99+", bằng 0 thì ẩn. Tải lại mỗi 60 giây, **chỉ khi** có thao tác trong 5 phút gần
nhất và tab đang hiện, để không giữ phiên đăng nhập sống mãi (quyết định 16). Lỗi thì giữ số cũ, không báo.

---

## Phần 3 — Ánh xạ sang biến CSS của shadcn (`src/index.css`)

| Biến shadcn | Giá trị | Ghi chú |
|---|---|---|
| `--background` / `--card` / `--popover` | `#FFFFFF` | |
| `--foreground` (và các `*-foreground` nền sáng) | `#18181B` | |
| `--primary` / `--primary-foreground` | `#166B40` / `#FFFFFF` | Thêm `--primary-hover #125A36`, `--primary-active #0E4A2C` |
| `--secondary` / `--muted` | `#F4F4F5` | |
| `--muted-foreground` | `#52525B` | Không dùng `#71717A` để giữ AA trên nền muted |
| `--accent` / `--accent-foreground` | `#EDFAF1` / `#0E4A2C` | Hover menu, hover dòng |
| `--destructive` | `#B42318` | |
| `--border` | `#E4E4E7` | |
| `--input` | `#8A8A93` | |
| `--ring` | `#166B40` | |
| `--radius` | `0.75rem` (12px) | `md` = 8px, `sm` = 6px; nút ghi đè `rounded-full` |
| `--font-sans` | `'Inter Variable', system-ui, sans-serif` | |
| Thêm mới | `--success-*`, `--warning-*`, `--danger-*`, `--info-*`, `--neutral-*` (bg/fg/strong) | Khai báo trong `@theme inline` để dùng `bg-success-bg`… |
| `.dark` | đã bỏ | Ngoài phạm vi v1 (Phần 6, quyết định 6) |

Token đặt ở file riêng `src/styles/tokens.css` (lớp primitive → semantic) để storefront sao chép
hoặc dùng chung qua gói sau này.

---

## Phần 4 — Rà lại bản kế hoạch so với lối mòn

| Điểm đã sửa | Lý do |
|---|---|
| Ban đầu định dùng eyebrow chữ hoa + `ss03` như Shopify → **bỏ** | Eyebrow là "template chrome"; `ss03` chưa kiểm với dấu tiếng Việt. |
| Ban đầu định để slug bằng font mono → **dùng Inter màu `ink-2`, có dấu `/` đầu** | Mono cho nhãn dữ liệu nhỏ là lối mòn; tiền tố `/` đã đủ báo hiệu đây là đường dẫn. |
| Ban đầu định bỏ nút pill cho CMS vì "bảng dày" → **giữ pill cho nút có chữ** | Pill là sợi chỉ nối CMS với storefront; nút icon trong dòng dùng vuông bo 8px nên không chật. |
| Ban đầu định dùng thẻ bo + bóng cho từng nhóm danh mục → **một bảng liền, chỉ hairline** | Chặt nội dung thành nhiều thẻ giống nhau là bộ kit SaaS mặc định; bảng liền quét nhanh hơn. |
| Giữ lại một điểm nhấn: **gân lá** trong cây danh mục | Gắn với chất liệu "tạp hoá/rau lá", và đồng thời mã hoá thông tin (quan hệ cha–con). |

---

## Phần 5 — Hàm pure dự kiến tách (để màn hình chỉ nối dữ liệu)

| Hàm | Việc | Test chính |
|---|---|---|
| `mapProblemToUi(problem, context)` | `ProblemDetail` + thao tác → `{ kind: 'field' \| 'banner' \| 'toast', field?, tone, message, traceId? }` | từng `code` ở bảng 2.7; `VALIDATION_FAILED` có/không có `errors`, field lạ; body null/không phải JSON; `code` lạ → toast chung; thiếu `traceId` |
| `flattenCategoryTree(tree, expanded)` | cây → mảng dòng `{ id, depth, isLastChild, hasChildren, childCount, hiddenByParent }` | cây rỗng; gốc không con; gốc thu gọn; con cuối (`isLastChild` cho gân lá); `expanded` thiếu id → coi như mở |
| `needsHideConfirmation(node, nextVisible)` | → `{ confirm: boolean, visibleChildCount }` | gốc còn con đang hiện + tắt → hỏi; gốc không con / con đều ẩn → không; danh mục con → không; bật hiện → không |
| `effectiveVisibility(node, parent)` | → `'visible' \| 'hidden' \| 'hidden-by-parent'` | gốc ẩn/hiện; con hiện + cha ẩn; con ẩn + cha ẩn; parent null |
| `moveWithinLevel(ids, fromIndex, toIndex)` | → `orderedIds` mới cho `PUT /order` (dùng cho kéo thả, bàn phím và "Chuyển lên/xuống") | đầu/cuối; cùng vị trí; chỉ số ngoài phạm vi; mảng 1 phần tử |
| `rowMenuState(row, level)` | → mục menu dòng nào bật/khoá kèm lý do | dòng đầu/cuối cấp; cấp 1 phần tử; gốc 50/50 con; còn con → khoá Xoá; dòng con không có "Thêm danh mục con" |
| `toggleConflictOutcome(intendedVisible, latest)` | xung đột khi ẩn/hiện từ menu → `'already-applied' \| 'changed'` | bản mới đã đúng ý; bản mới khác ý; `latest` null (đã bị xoá) |
| `buildCategoryPayload(formValues, mode, version?)` | → body POST/PUT; mô tả rỗng → `null` | tạo vs sửa; thiếu version khi sửa; mô tả chỉ khoảng trắng; parentId "" → null |
| `parentOptions(tree, editingId)` | → lựa chọn cha kèm `disabled` + lý do | loại chính nó; gốc đủ 50 con; danh mục đang có con → khoá trường |
| `utf16Length(normalized)` + `normalizeName(s)` + `normalizeDescription(s)` | đếm ký tự giống backend (tên: NFC, cắt/gộp khoảng trắng; mô tả: NFC, chỉ cắt đầu cuối, giữ xuống dòng; rỗng → null) | emoji ngoài BMP = 2; tổ hợp dấu NFD → NFC; chuỗi rỗng; toàn khoảng trắng; đúng 100/101 và 500/501; mô tả có dòng trống ở đầu/cuối và giữa |

> Công cụ test đã có: Vitest + Testing Library + MSW (xem `CLAUDE.md`).

---

## Phần 6 — Quyết định đã chốt (2026-12-22)

| # | Câu hỏi | Quyết định v1 |
|---|---|---|
| 1 | Xung đột 409 khi sửa | Banner + nút "Tải bản mới nhất": thay form bằng bản mới, liệt kê trường đã khác. Không gộp từng trường (mục 2.7). |
| 2 | Sắp xếp | Thả là lưu ngay, cập nhật lạc quan; lỗi thì trả thứ tự cũ (mục 2.5). |
| 3 | Ẩn danh mục gốc | Hỏi xác nhận khi gốc còn danh mục con đang hiện (mục 2.6). |
| 4 | Xoá danh mục còn sản phẩm | Backend chặn khi còn danh mục con hoặc sản phẩm (kể cả sản phẩm đang ẩn); câu báo nhắc cả hai. |
| 5 | Tìm kiếm/lọc trên cây | Không có ở v1; kéo thả luôn bật. Xem lại khi số danh mục thực tế lớn. |
| 6 | Giao diện tối | Ngoài phạm vi v1. |
| 7 | Logo / tên thương hiệu | Chưa chốt — tạm "Tạp hoá CMS" ở thanh bên; đổi khi có tên chính thức. |
| 8 | Xung đột khi ẩn/hiện từ menu dòng | Không tự gửi lại; báo + tải lại cây; bản mới đã đúng ý thì báo đã xong (mục 2.7). |
| 9 | Sắp xếp không cần kéo / trên cảm ứng | "Chuyển lên"/"Chuyển xuống" trong menu dòng, mọi thiết bị (WCAG 2.2 — 2.5.7); kéo thả chỉ màn hình rộng (mục 2.5). |
| 10 | Mô tả nhiều dòng | Có; giữ xuống dòng (khớp backend) (mục 2.6). |
| 11 | "Thêm danh mục con" trên dòng gốc | Có, điền sẵn cha, khoá khi đủ 50 con (mục 2.4). |
| 12 | "Lưu và thêm tiếp" | Không ở v1. |
| 13 | Nhớ trạng thái thu gọn/mở | Không ở v1; mặc định mở tất cả. |
| 14 | Thứ tự bị ghi đè khi hai người cùng sắp | Chấp nhận "lượt sau thắng" ở v1; tải lại cây sau mỗi lần lưu thứ tự. |

### Đăng nhập (2026-12-23, mục 2.11)

| # | Câu hỏi | Quyết định v1 |
|---|---|---|
| 15 | Hết phiên khi đang nhập dở form | Chuyển ngay sang trang đăng nhập, dữ liệu chưa lưu bị bỏ, không hỏi. |
| 16 | "30 phút không thao tác" | Theo tương tác thật (gõ phím, bấm, chạm): còn tương tác thì CMS tự gia hạn; di chuột, cuộn không tính. |
| 17 | Đăng xuất ở một tab | Mọi tab CMS khác về trang đăng nhập ngay. |
| 18 | Ô nhập lại mật khẩu mới | Có. |
| 19 | Nút hiện/ẩn mật khẩu | Có, ở mọi ô mật khẩu. |
| 20 | Đổi mật khẩu | Trang riêng `/account/password`, mở từ khu vực tài khoản. |
| 21 | Banner tạm khoá | Giờ thử lại cố định ("Thử lại lúc 15:30"), không đếm ngược. |
| 22 | Đăng nhập lại sau hết phiên | Về trang đang ở trước đó (đường dẫn nội bộ hợp lệ), không có thì Tổng quan. |
| 23 | Tên tài khoản | Lấy từ "tài khoản của tôi" của máy chủ; tạm dùng thông tin trong phản hồi đăng nhập để hiện ngay. |
| 24 | Sau khi chủ động đăng xuất | Không ghi nhớ trang; đăng nhập tiếp vào Tổng quan. |
| 25 | Đang khôi phục đăng nhập | Mọi trang, kể cả trang đăng nhập, chỉ hiện màn hình chờ. |
| 26 | Lỗi dùng chung | Không đủ quyền: câu chung theo `code` ở mọi màn hình. Mạng/5xx giữ câu đã duyệt của từng màn hình. |

### Sản phẩm (2026-12-24, mục 2.12)

| # | Câu hỏi | Quyết định v1 |
|---|---|---|
| 27 | Tạo / sửa ở đâu | Trang riêng có đường dẫn; tạo xong sang trang sửa để thêm ảnh; sửa xong ở lại trang. |
| 28 | Chỉnh tồn kho | Hộp thoại riêng, từ menu dòng và trang sửa; nhập số tồn mới, không phải số cộng thêm. |
| 29 | Ẩn sản phẩm | Không hỏi xác nhận. |
| 30 | Gỡ ảnh | Hỏi xác nhận vì không lấy lại được. |
| 31 | Vị trí chụp trong ảnh | CMS chỉ nhắc; máy chủ xoá khi nhận ảnh (việc của backend, trước khi chạy thật). |
| 32 | Cảnh báo sắp hết hàng | Không ở v1; chỉ có "Hết hàng" khi tồn bằng 0. |

### Đơn hàng (2026-12-25, mục 2.13)

| # | Câu hỏi | Quyết định v1 |
|---|---|---|
| 33 | Hỏi xác nhận | Ở mọi thao tác trên đơn, vì không có bước quay lại. |
| 34 | Tự tải lại số đơn chờ | Ngừng khi không thao tác 5 phút; phiên 30 phút giữ nguyên. Báo đơn mới khi vắng máy là việc của backend. |
| 35 | Từ khoá tìm đơn | Không ghi lên đường dẫn vì có thể là số điện thoại khách. |
