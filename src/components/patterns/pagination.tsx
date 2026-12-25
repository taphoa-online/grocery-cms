import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { Link, type To } from "react-router"

import { buttonVariants } from "@/components/ui/button"
import { paginationItems } from "@/lib/pagination"
import { cn } from "@/lib/utils"
import { t } from "@/locales"

const itemClass = cn(
  buttonVariants({ variant: "ghost", size: "sm" }),
  "min-w-8 px-2 tabular-nums pointer-coarse:h-11 pointer-coarse:min-w-11"
)

/**
 * Thanh phân trang (DESIGN.md 2.12). Mỗi trang là một link thật nên mở tab mới, gửi cho người khác được. Chỉ có
 * một trang thì không hiện.
 */
export function Pagination({
  page,
  totalPages,
  linkTo,
  linkState,
  onNavigate,
}: {
  page: number
  totalPages: number
  linkTo: (page: number) => To
  /** Gắn vào mọi link (vd. từ khoá tìm không ghi lên đường dẫn). */
  linkState?: unknown
  /** Chạy khi bấm sang trang khác (vd. cuộn về đầu danh sách). */
  onNavigate?: () => void
}) {
  if (totalPages <= 1) return null

  const step = (target: number, label: string, side: "prev" | "next") => {
    const Icon = side === "prev" ? ChevronLeftIcon : ChevronRightIcon
    const content = (
      <>
        {side === "prev" && <Icon aria-hidden />}
        <span className="max-md:sr-only">{label}</span>
        {side === "next" && <Icon aria-hidden />}
      </>
    )
    return target < 1 || target > totalPages ? (
      <span
        aria-disabled
        className={cn(itemClass, "cursor-not-allowed opacity-50")}
      >
        {content}
      </span>
    ) : (
      <Link
        to={linkTo(target)}
        state={linkState}
        onClick={onNavigate}
        className={itemClass}
      >
        {content}
      </Link>
    )
  }

  return (
    <nav aria-label={t.common.pagination.label}>
      <ul className="flex flex-wrap items-center gap-1">
        <li>{step(page - 1, t.common.pagination.previous, "prev")}</li>
        {paginationItems(page, totalPages).map((item) => (
          <li key={item}>
            {typeof item === "number" ? (
              <Link
                to={linkTo(item)}
                state={linkState}
                onClick={onNavigate}
                aria-label={t.common.pagination.page(item)}
                aria-current={item === page ? "page" : undefined}
                className={cn(
                  itemClass,
                  "aria-[current=page]:bg-brand-100 aria-[current=page]:text-brand-800"
                )}
              >
                {item}
              </Link>
            ) : (
              <span aria-hidden className="px-1 text-ink-2">
                …
              </span>
            )}
          </li>
        ))}
        <li>{step(page + 1, t.common.pagination.next, "next")}</li>
      </ul>
    </nav>
  )
}
