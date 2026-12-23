import {
  BoxesIcon,
  EllipsisIcon,
  EyeIcon,
  EyeOffIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"
import { useNavigate } from "react-router"

import { productEditPath } from "@/app/paths"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { t } from "@/locales"

import type { ProductListItem } from "../lib/types"

/** Menu "⋯" của một dòng (DESIGN.md 2.12). */
export function ProductRowMenu({
  product,
  linkState,
  onEditStock,
  onToggleVisibility,
  onDelete,
}: {
  product: ProductListItem
  linkState?: unknown
  onEditStock: (product: ProductListItem) => void
  onToggleVisibility: (product: ProductListItem, next: boolean) => void
  onDelete: (product: ProductListItem) => void
}) {
  const texts = t.products.menu
  const navigate = useNavigate()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={texts.trigger(product.name)}
        >
          <EllipsisIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem
          onSelect={() =>
            void navigate(productEditPath(product.id), { state: linkState })
          }
        >
          <PencilIcon aria-hidden />
          {texts.edit}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onEditStock(product)}>
          <BoxesIcon aria-hidden />
          {t.products.stock.title}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => onToggleVisibility(product, !product.visible)}
        >
          {product.visible ? (
            <EyeOffIcon aria-hidden />
          ) : (
            <EyeIcon aria-hidden />
          )}
          {product.visible ? texts.hide : texts.show}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem tone="danger" onSelect={() => onDelete(product)}>
          <Trash2Icon aria-hidden />
          {texts.remove}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
