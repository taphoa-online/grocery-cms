import { Skeleton } from "@/components/ui/skeleton"
import { t } from "@/locales"

/** 8 dòng xen kẽ gốc/con: hình dạng giống bảng thật để trang không nhảy khi dữ liệu về. */
const ROWS: ReadonlyArray<{ child: boolean; width: string }> = [
  { child: false, width: "w-40" },
  { child: true, width: "w-32" },
  { child: true, width: "w-36" },
  { child: false, width: "w-28" },
  { child: true, width: "w-44" },
  { child: false, width: "w-36" },
  { child: true, width: "w-28" },
  { child: true, width: "w-32" },
]

/** Trạng thái tải lần đầu (DESIGN.md 2.9): skeleton đúng hình bảng, không spinner toàn trang. */
export function CategoryTableSkeleton() {
  return (
    <div
      role="status"
      aria-label={t.common.loading}
      className="overflow-hidden rounded-lg border border-hairline"
    >
      <div className="h-10 bg-surface-2" />
      {ROWS.map((row, i) => (
        <div
          key={i}
          className={
            row.child
              ? "flex h-11 items-center gap-4 border-t border-hairline px-3 pl-10"
              : "flex h-11 items-center gap-4 border-t border-hairline bg-brand-50 px-3"
          }
        >
          <Skeleton className={`h-4 ${row.width}`} />
          <Skeleton className="ml-auto hidden h-4 w-24 md:block" />
          <Skeleton className="h-5 w-24 rounded-pill" />
          <Skeleton className="hidden h-4 w-12 md:block" />
        </div>
      ))}
    </div>
  )
}
