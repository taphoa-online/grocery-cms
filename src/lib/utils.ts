import { createCn } from "cn/config"

/**
 * Gộp class Tailwind, class sau thắng class trước cùng nhóm.
 *
 * Phải khai báo các token tự đặt trong src/index.css: nếu không, `cn` đoán `text-body` là màu chữ
 * và `cn("text-body", "text-ink")` sẽ âm thầm bỏ mất cỡ chữ. Thêm token cỡ chữ / bo góc / bóng mới
 * ở index.css thì thêm tên vào đây (có test ở utils.test.ts).
 *
 * Luôn import `cn` từ "@/lib/utils", không import thẳng từ gói "cn" (ESLint chặn).
 */
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "page-title",
            "section-title",
            "body",
            "body-strong",
            "caption",
            "table-head",
          ],
        },
      ],
      rounded: [{ rounded: ["pill"] }],
      shadow: [{ shadow: ["popover", "overlay"] }],
    },
  },
})
