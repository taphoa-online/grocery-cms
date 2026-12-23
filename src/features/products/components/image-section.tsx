import { useId, useRef, useState } from "react"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  EllipsisIcon,
  GripVerticalIcon,
  PlusIcon,
  StarIcon,
  Trash2Icon,
} from "lucide-react"

import { Card } from "@/components/patterns/card"
import { ProductThumb } from "@/components/patterns/product-thumb"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { t } from "@/locales"

import { useReorderImages } from "../api/use-image-mutations"
import type { ImageUpload } from "../api/use-image-upload"
import { imageActions, type ImageActionState } from "../lib/image-actions"
import { IMAGE_TYPES } from "../lib/image-files"
import { IMAGE_MAX_COUNT } from "../lib/limits"
import type { AdminProduct, ProductImage } from "../lib/types"
import { RemoveImageDialog } from "./remove-image-dialog"
import { ImageReorderProvider, useSortableImage } from "./sortable-images"
import { UploadList } from "./upload-list"

const lockedProps = (state: ImageActionState) =>
  state.enabled
    ? {}
    : { disabled: true, reason: t.products.images.locked[state.reason] }

function ImageTile({
  image,
  index,
  count,
  productName,
  busy,
  onMove,
  onRemove,
}: {
  image: ProductImage
  index: number
  count: number
  productName: string
  busy: { reorder: boolean; remove: boolean }
  onMove: (from: number, to: number) => void
  onRemove: () => void
}) {
  const texts = t.products.images
  const name = texts.position(index + 1)
  const { ref, handleRef, isDragging } = useSortableImage({
    id: image.id,
    index,
    name,
    disabled: busy.reorder || count < 2,
  })
  const actions = imageActions(index, count, busy)

  return (
    <li
      ref={ref}
      className={cn("w-36 rounded-md bg-canvas", isDragging && "opacity-60")}
    >
      <div className="relative">
        <ProductThumb
          url={image.url}
          alt={texts.alt(index + 1, productName)}
          className="size-36 rounded-md"
        />
        {index === 0 && (
          <Badge tone="success" className="absolute bottom-2 left-2">
            {texts.cover}
          </Badge>
        )}
      </div>
      <div className="mt-1 flex items-center justify-between gap-2">
        <span className="text-caption text-ink-2">{name}</span>
        <div className="flex items-center gap-2">
          <button
            ref={handleRef}
            type="button"
            disabled={busy.reorder || count < 2}
            aria-label={texts.reorder.handle(name)}
            className="hit-area-24 hidden size-6 cursor-grab touch-none items-center justify-center rounded-sm text-ink-2 outline-none hover:bg-brand-100 focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent md:pointer-fine:inline-flex"
          >
            <GripVerticalIcon aria-hidden className="size-4" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={texts.menu.trigger(name)}
              >
                <EllipsisIcon aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem
                {...lockedProps(actions.makeCover)}
                onSelect={() => onMove(index, 0)}
              >
                <StarIcon aria-hidden />
                {texts.menu.makeCover}
              </DropdownMenuItem>
              <DropdownMenuItem
                {...lockedProps(actions.moveForward)}
                onSelect={() => onMove(index, index - 1)}
              >
                <ArrowLeftIcon aria-hidden />
                {texts.menu.moveForward}
              </DropdownMenuItem>
              <DropdownMenuItem
                {...lockedProps(actions.moveBack)}
                onSelect={() => onMove(index, index + 1)}
              >
                <ArrowRightIcon aria-hidden />
                {texts.menu.moveBack}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                tone="danger"
                {...lockedProps(actions.remove)}
                onSelect={onRemove}
              >
                <Trash2Icon aria-hidden />
                {texts.menu.remove}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </li>
  )
}

/**
 * Khu ảnh ở trang sửa (DESIGN.md 2.12): thêm, sắp xếp, gỡ — lưu ngay, không chờ nút lưu của form. Thêm và sắp xếp /
 * gỡ khoá lẫn nhau vì máy chủ đòi đúng mọi ảnh khi sắp xếp (research R12). `upload` do trang giữ để hỏi khi rời đi.
 */
export function ImageSection({
  product,
  upload,
  onGone,
}: {
  product: Pick<AdminProduct, "id" | "name" | "images">
  upload: ImageUpload
  onGone: () => void
}) {
  const texts = t.products.images
  const noteId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const { move, isReordering } = useReorderImages(product.id, { onGone })
  const [removingId, setRemovingId] = useState<number | null>(null)
  const [moved, setMoved] = useState("")
  const { images } = product
  const count = images.length
  const isFull = count >= IMAGE_MAX_COUNT
  const busy = {
    reorder: upload.isBusy,
    remove: upload.isBusy || isReordering,
  }

  const onMove = (from: number, to: number) => {
    if (move(from, to)) setMoved(texts.reorder.moved(from + 1, to + 1))
  }

  return (
    <Card
      className="mt-4"
      title={texts.title(count, IMAGE_MAX_COUNT)}
      description={t.products.savedImmediately}
      actions={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="pointer-coarse:h-11"
          disabled={isFull || upload.isBusy || isReordering}
          aria-describedby={isFull ? noteId : undefined}
          onClick={() => inputRef.current?.click()}
        >
          <PlusIcon aria-hidden />
          {texts.add}
        </Button>
      }
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        accept={IMAGE_TYPES.join(",")}
        aria-label={texts.add}
        onChange={(event) => {
          const selected = Array.from(event.target.files ?? [])
          // Xoá lựa chọn để chọn lại đúng tệp đó vẫn báo thay đổi.
          event.target.value = ""
          if (selected.length > 0) upload.add(selected)
        }}
      />
      <div className="mb-4 text-caption text-ink-2">
        <p>{texts.rules}</p>
        <p>{texts.locationHint}</p>
        {isFull && (
          <p id={noteId} className="mt-1 text-ink">
            {texts.full(IMAGE_MAX_COUNT)}
          </p>
        )}
      </div>

      {count === 0 ? (
        <p className="text-body text-ink-2">{texts.empty}</p>
      ) : (
        <ImageReorderProvider onReorder={onMove}>
          <ul
            aria-label={texts.gridLabel}
            className="flex flex-wrap gap-4 max-md:gap-3"
          >
            {images.map((image, index) => (
              <ImageTile
                key={image.id}
                image={image}
                index={index}
                count={count}
                productName={product.name}
                busy={busy}
                onMove={onMove}
                onRemove={() => setRemovingId(image.id)}
              />
            ))}
          </ul>
        </ImageReorderProvider>
      )}

      <UploadList
        items={upload.items}
        locked={upload.isBusy || isReordering}
        onRetry={upload.retry}
        onRecheck={upload.recheck}
        onDismiss={upload.dismiss}
      />
      <div role="status" aria-live="polite" className="sr-only">
        <p>{upload.announcement}</p>
        <p>{moved}</p>
      </div>

      {removingId !== null && (
        <RemoveImageDialog
          productId={product.id}
          imageId={removingId}
          onClose={() => setRemovingId(null)}
          onGone={onGone}
        />
      )}
    </Card>
  )
}
