import { t } from "@/locales"

/**
 * Thanh mảnh 2px brand-600 trên đầu vùng nội dung khi đang tải lại nền / đang gửi (DESIGN.md 2.5, 2.9).
 * Giảm chuyển động: thanh đứng yên toàn chiều rộng thay vì chạy.
 */
export function TopProgress({ active }: { active: boolean }) {
  if (!active) return null
  return (
    <div
      role="progressbar"
      aria-label={t.common.loading}
      className="relative h-0.5 w-full overflow-hidden rounded-pill bg-brand-100"
    >
      <div className="absolute inset-y-0 left-0 w-1/3 animate-[top-progress_1.2s_ease-in-out_infinite] bg-brand-600 motion-reduce:w-full motion-reduce:animate-none" />
    </div>
  )
}
