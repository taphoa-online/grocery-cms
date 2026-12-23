import type { ReactNode } from "react"
import { Link } from "react-router"

import { productEditPath } from "@/app/paths"
import { ProductThumb } from "@/components/patterns/product-thumb"
import { UpdatedAt } from "@/components/patterns/updated-at"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { formatNumber, formatVnd } from "@/lib/money"
import { cn } from "@/lib/utils"
import { t } from "@/locales"

import { productVisibility, type CategoryIndex } from "../lib/product-display"
import type { ProductListItem, ProductVisibility } from "../lib/types"

const BADGE_TONE: Record<ProductVisibility, "success" | "neutral" | "warning"> =
  {
    visible: "success",
    hidden: "neutral",
    "hidden-by-category": "warning",
  }

export function ProductVisibilityBadge({
  product,
  index,
}: {
  product: { visible: boolean; categoryId: number }
  index: CategoryIndex | null
}) {
  const { status, hiddenBy } = productVisibility(product, index)
  const label = t.products.visibility[status]
  const tone = BADGE_TONE[status]
  if (hiddenBy === null) return <Badge tone={tone}>{label}</Badge>
  const hint = t.products.hiddenByCategoryHint(hiddenBy)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* Focus được để người dùng bàn phím cũng đọc được lý do. */}
        <Badge tone={tone} tabIndex={0}>
          {label}
          <span className="sr-only">. {hint}</span>
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{hint}</TooltipContent>
    </Tooltip>
  )
}

/** Dưới 768px mỗi dòng thành một thẻ: ảnh trái, tên / giá / tồn / trạng thái xếp dọc, menu phải. */
const ROW_NARROW =
  "max-md:grid max-md:h-auto max-md:grid-cols-[auto_minmax(0,1fr)_auto] max-md:gap-y-1 max-md:py-3"
const STACKED = "max-md:col-start-2 max-md:text-left"
/** Danh mục và cập nhật chỉ hiện khi đủ chỗ, để cột menu không bị đẩy ra ngoài khung (vùng nội dung ở 1024px chỉ 720px). */
const WIDE_ONLY = "max-xl:hidden"

function ProductRow({
  product,
  index,
  now,
  linkState,
  flash,
  onFlashEnd,
  actions,
}: {
  product: ProductListItem
  index: CategoryIndex | null
  now: Date
  linkState: unknown
  flash: boolean
  onFlashEnd?: () => void
  actions?: ReactNode
}) {
  return (
    <TableRow
      data-flash={flash || undefined}
      onAnimationEnd={flash ? onFlashEnd : undefined}
      className={cn(
        "h-14",
        ROW_NARROW,
        flash && "animate-[row-flash_600ms_ease-out] motion-reduce:animate-none"
      )}
    >
      <TableCell className="w-16 pr-0 max-md:row-span-4">
        <ProductThumb url={product.images[0]?.url} />
      </TableCell>
      {/* Cột tên lấy phần rộng còn lại; tên dài tối đa hai dòng thay vì đẩy cột khác. */}
      <TableCell className="md:w-full md:max-w-0">
        <Link
          to={productEditPath(product.id)}
          state={linkState}
          title={product.name}
          className="line-clamp-2 rounded-sm text-body-strong text-ink underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring max-md:line-clamp-none"
        >
          {product.name}
        </Link>
        <span className="block text-caption text-ink-2">{product.sku}</span>
      </TableCell>
      <TableCell className={cn("min-w-32 text-ink-2", WIDE_ONLY)}>
        <span className="line-clamp-2">{product.categoryName}</span>
      </TableCell>
      <TableCell
        className={cn("text-right tabular-nums xl:whitespace-nowrap", STACKED)}
      >
        {t.products.pricePerUnit(formatVnd(product.price), product.unit)}
      </TableCell>
      <TableCell className={cn("text-right tabular-nums", STACKED)}>
        {product.stock.quantity === 0 ? (
          <Badge tone="warning">{t.products.outOfStock}</Badge>
        ) : (
          <>
            <span className="text-ink-2 md:sr-only">
              {t.products.columns.stock}:{" "}
            </span>
            {formatNumber(product.stock.quantity)}
          </>
        )}
      </TableCell>
      <TableCell className={STACKED}>
        <ProductVisibilityBadge product={product} index={index} />
      </TableCell>
      <TableCell className={cn("text-right", WIDE_ONLY)}>
        <UpdatedAt iso={product.updatedAt} now={now} />
      </TableCell>
      {actions && (
        <TableCell className="w-12 text-right max-md:col-start-3 max-md:row-start-1">
          {actions}
        </TableCell>
      )}
    </TableRow>
  )
}

/** Bảng sản phẩm (DESIGN.md 2.12). `busy`: đang hiện dữ liệu của trang trước nên khoá mọi thao tác trong bảng. */
export function ProductTable({
  products,
  index,
  linkState,
  busy = false,
  flashId = null,
  onFlashEnd,
  renderActions,
}: {
  products: readonly ProductListItem[]
  index: CategoryIndex | null
  /** Gắn vào link sang trang sửa để quay lại đúng bộ lọc. */
  linkState?: unknown
  busy?: boolean
  flashId?: number | null
  onFlashEnd?: () => void
  renderActions?: (product: ProductListItem) => ReactNode
}) {
  const now = new Date()
  const columns = t.products.columns
  return (
    <div
      inert={busy}
      className={cn("transition-opacity", busy && "opacity-60")}
    >
      <Table aria-label={t.products.tableLabel}>
        <TableHeader className="max-md:sr-only">
          <TableRow className="border-t-0 hover:bg-transparent">
            <TableHead className="w-16">
              <span className="sr-only">{columns.image}</span>
            </TableHead>
            <TableHead>{columns.name}</TableHead>
            <TableHead className={WIDE_ONLY}>{columns.category}</TableHead>
            <TableHead className="text-right">{columns.price}</TableHead>
            <TableHead className="text-right">{columns.stock}</TableHead>
            <TableHead>{columns.visibility}</TableHead>
            <TableHead className={cn("text-right", WIDE_ONLY)}>
              {columns.updatedAt}
            </TableHead>
            {renderActions && (
              <TableHead className="w-12">
                <span className="sr-only">{columns.actions}</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => (
            <ProductRow
              key={product.id}
              product={product}
              index={index}
              now={now}
              linkState={linkState}
              flash={product.id === flashId}
              onFlashEnd={onFlashEnd}
              actions={renderActions?.(product)}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
