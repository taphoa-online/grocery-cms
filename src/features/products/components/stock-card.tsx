import { Card } from "@/components/patterns/card"
import { UpdatedAt } from "@/components/patterns/updated-at"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatNumber } from "@/lib/money"
import { t } from "@/locales"

import type { AdminProduct } from "../lib/types"

/** Khối "Tồn kho" ở trang sửa: chỉ xem, chỉnh trong hộp riêng. */
export function StockCard({
  product,
  onEdit,
}: {
  product: Pick<AdminProduct, "stock" | "unit">
  onEdit: () => void
}) {
  const texts = t.products.stock
  const { quantity, updatedAt } = product.stock
  return (
    <Card title={texts.cardTitle} description={t.products.savedImmediately}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-body-strong tabular-nums">
          {t.products.quantityWithUnit(formatNumber(quantity), product.unit)}
        </span>
        {quantity === 0 && (
          <Badge tone="warning">{t.products.outOfStock}</Badge>
        )}
      </div>
      <p className="mt-1 text-caption text-ink-2">
        {texts.updatedAt} <UpdatedAt iso={updatedAt} now={new Date()} />
      </p>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="mt-3 pointer-coarse:h-11"
        onClick={onEdit}
      >
        {texts.title}
      </Button>
    </Card>
  )
}
