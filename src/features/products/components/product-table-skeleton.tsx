import { Skeleton } from "@/components/ui/skeleton"
import { t } from "@/locales"

const WIDTHS = ["w-40", "w-52", "w-36", "w-48", "w-44", "w-56", "w-32", "w-40"]

/** Tải lần đầu (DESIGN.md 2.9): 8 dòng đúng hình bảng để trang không nhảy khi dữ liệu về. */
export function ProductTableSkeleton() {
  return (
    <div
      role="status"
      aria-label={t.common.loading}
      className="overflow-hidden rounded-lg border border-hairline"
    >
      <div className="h-10 bg-surface-2" />
      {WIDTHS.map((width, i) => (
        <div
          key={i}
          className="flex h-14 items-center gap-4 border-t border-hairline px-3"
        >
          <Skeleton className="size-10 shrink-0" />
          <Skeleton className={`h-4 max-w-1/2 ${width}`} />
          <Skeleton className="ml-auto hidden h-4 w-24 md:block" />
          <Skeleton className="h-4 w-20 max-md:ml-auto" />
          <Skeleton className="hidden h-5 w-24 rounded-pill md:block" />
        </div>
      ))}
    </div>
  )
}
