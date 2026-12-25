import { useEffect, useRef, useState, type FormEvent } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Loader2Icon } from "lucide-react"

import { Field } from "@/components/patterns/field"
import { InlineBanner } from "@/components/patterns/inline-banner"
import { notify } from "@/components/patterns/notify"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { isApiError } from "@/lib/api/api-error"
import { formatNumber } from "@/lib/money"
import { t } from "@/locales"

import { handleProductError } from "../api/handle-product-error"
import {
  useFetchLatestProduct,
  useUpdateStock,
} from "../api/use-product-mutations"
import { productFieldErrorText } from "../lib/field-error-text"
import { PRODUCT_ERROR_CODES } from "../lib/product-errors"
import { buildStockBody, validateStock } from "../lib/stock-form"
import type { ProductFieldError, ProductListItem } from "../lib/types"

/**
 * nhập → (xung đột → đang đọc số mới → `changed`: chờ bấm lưu lần nữa | `readFailed`: khoá lưu, "Thử lại" việc đọc).
 */
type Phase = "input" | "reading" | "changed" | "readFailed"

/**
 * Hộp chỉnh tồn kho (DESIGN.md 2.12, research R6). Dùng `stock.version`, không đụng phiên bản thông tin. Đặt NGOÀI
 * form sản phẩm: sự kiện submit của React nổi qua portal, đặt trong sẽ lưu luôn form ngoài.
 */
export function StockDialog({
  product,
  onClose,
  onSaved,
  onGone,
}: {
  product: Pick<ProductListItem, "id" | "name" | "unit" | "stock">
  onClose: () => void
  onSaved?: () => void
  /** Sản phẩm đã bị xoá. */
  onGone: (traceId: string | null) => void
}) {
  const texts = t.products.stock
  const queryClient = useQueryClient()
  const update = useUpdateStock()
  const fetchLatest = useFetchLatestProduct()
  const inputRef = useRef<HTMLInputElement>(null)
  const [stock, setStock] = useState(product.stock)
  const [value, setValue] = useState("")
  const [error, setError] = useState<ProductFieldError | undefined>()
  const [phase, setPhase] = useState<Phase>("input")
  const [readTraceId, setReadTraceId] = useState<string | null>(null)
  /** Tăng để đặt lại focus vào ô sau khi ô mở khoá. */
  const [focusCount, setFocusCount] = useState(0)

  const isBusy = update.isPending || phase === "reading"
  useEffect(() => {
    if (focusCount > 0 && !isBusy) inputRef.current?.focus()
  }, [focusCount, isBusy])

  const readLatest = async () => {
    setPhase("reading")
    try {
      const latest = await fetchLatest(product.id)
      setStock(latest.stock)
      setPhase("changed")
      setFocusCount((n) => n + 1)
    } catch (readError) {
      if (
        isApiError(readError) &&
        readError.code === PRODUCT_ERROR_CODES.notFound
      ) {
        onGone(readError.traceId)
        return
      }
      setReadTraceId(isApiError(readError) ? readError.traceId : null)
      setPhase("readFailed")
    }
  }

  const save = () => {
    if (isBusy || phase === "readFailed") return
    const found = validateStock(value)
    setError(found)
    if (found) {
      inputRef.current?.focus()
      return
    }
    update.mutate(
      { id: product.id, body: buildStockBody(value, stock) },
      {
        onSuccess: () => {
          notify.success(texts.saved)
          onSaved?.()
          onClose()
        },
        onError: (saveError) => {
          const decision = handleProductError(queryClient, saveError, "stock", {
            productId: product.id,
            retry: save,
          })
          if (decision.kind === "conflict") void readLatest()
          else if (decision.kind === "gone") onGone(decision.traceId)
          else {
            if (decision.kind === "field") setError(decision.errors.quantity)
            else if (decision.kind === "banner")
              setError({ key: "server", message: null })
            setFocusCount((n) => n + 1)
          }
        },
      }
    )
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        // Đang gửi thì không đóng: kết quả còn phải báo trong hộp.
        if (!open && !update.isPending) onClose()
      }}
    >
      <DialogContent>
        <DialogTitle>{texts.title}</DialogTitle>
        <DialogDescription className="break-words">
          {product.name}
        </DialogDescription>
        <form
          noValidate
          onSubmit={(event: FormEvent) => {
            event.preventDefault()
            save()
          }}
          className="mt-4"
        >
          {(phase === "changed" || phase === "readFailed") && (
            <InlineBanner
              className="mb-4"
              tone={phase === "changed" ? "info" : "danger"}
              title={
                phase === "changed"
                  ? texts.changed(formatNumber(stock.quantity))
                  : texts.readFailed
              }
              traceId={phase === "readFailed" ? readTraceId : null}
              action={
                phase === "readFailed" && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void readLatest()}
                  >
                    {t.common.retry}
                  </Button>
                )
              }
            />
          )}
          <p className="mb-4 text-body text-ink">
            {texts.current(formatNumber(stock.quantity), product.unit)}
          </p>
          <Field
            label={texts.quantity}
            required
            error={productFieldErrorText("quantity", error)}
            hint={texts.hint}
          >
            {(props) => (
              <Input
                {...props}
                ref={inputRef}
                inputMode="numeric"
                autoComplete="off"
                className="tabular-nums"
                disabled={isBusy}
                value={value}
                onChange={(event) => {
                  setValue(event.target.value)
                  setError(undefined)
                }}
              />
            )}
          </Field>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              disabled={update.isPending}
              onClick={onClose}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={isBusy || phase === "readFailed"}>
              {isBusy && (
                <Loader2Icon
                  aria-hidden
                  className="animate-spin motion-reduce:animate-none"
                />
              )}
              {isBusy ? t.products.form.saving : texts.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
