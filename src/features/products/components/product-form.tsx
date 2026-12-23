import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react"
import { useQueryClient } from "@tanstack/react-query"
import { ChevronLeftIcon, Loader2Icon } from "lucide-react"
import { Link, type To } from "react-router"

import { PageHeader } from "@/components/layout/page-header"
import { Card } from "@/components/patterns/card"
import { InlineBanner } from "@/components/patterns/inline-banner"
import { notify } from "@/components/patterns/notify"
import { useLeaveGuard } from "@/components/patterns/use-leave-guard"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { isApiError } from "@/lib/api/api-error"
import { t } from "@/locales"

import { handleProductError } from "../api/handle-product-error"
import {
  useCreateProduct,
  useFetchLatestProduct,
  useUpdateProduct,
} from "../api/use-product-mutations"
import type { CategoryOption } from "../lib/product-display"
import { PRODUCT_ERROR_CODES } from "../lib/product-errors"
import {
  buildCreateBody,
  buildUpdateBody,
  diffProductForm,
  emptyProductForm,
  isProductFormDirty,
  toProductForm,
  validateProductForm,
} from "../lib/product-form"
import type {
  AdminProduct,
  ProductErrorKey,
  ProductFieldErrors,
  ProductFormField,
  ProductFormValues,
} from "../lib/types"
import { ProductFormFields } from "./product-form-fields"

/** nhập → (xung đột → đang tải bản mới → nhập); đã bị xoá thì trang thay cả form (contracts/ui-states.md mục 2). */
type Phase = "input" | "conflict" | "loadingLatest"

/** Thứ tự ô trên form: ô lỗi đầu tiên nhận focus. */
const FIELD_ORDER: ProductFormField[] = [
  "name",
  "categoryId",
  "unit",
  "price",
  "stock",
  "sku",
  "barcode",
  "brand",
  "description",
]

export function BackToList({ to }: { to: To }) {
  return (
    <Link
      to={to}
      className="mb-2 inline-flex min-h-8 items-center gap-1 rounded-sm text-body text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:min-h-11"
    >
      <ChevronLeftIcon aria-hidden className="size-4" />
      {t.products.backToList}
    </Link>
  )
}

/**
 * Form tạo và sửa sản phẩm, chiếm cả trang (DESIGN.md 2.12). Giá trị khởi tạo một lần từ `product`; tải lại nền,
 * chỉnh tồn hay thêm ảnh không đè dữ liệu đang nhập. `version` là phiên bản THÔNG TIN đọc lúc mở.
 */
export function ProductForm({
  product,
  categories,
  backTo,
  aside,
  unfinishedUploads = false,
  onCreated,
  onGone,
}: {
  /** Sản phẩm đang sửa; bỏ trống khi tạo mới. */
  product?: AdminProduct
  categories: readonly CategoryOption[]
  backTo: To
  /** Khối bên phải dưới "Hiển thị với khách". Hộp thoại có form riêng thì đặt ngoài ProductForm. */
  aside?: ReactNode
  /** Còn ảnh chưa tải xong: rời trang cũng phải hỏi. */
  unfinishedUploads?: boolean
  onCreated?: (created: AdminProduct) => void
  onGone?: () => void
}) {
  const texts = t.products.form
  const mode = product ? "edit" : "create"
  const visibleId = useId()
  const queryClient = useQueryClient()
  const create = useCreateProduct()
  const update = useUpdateProduct()
  const fetchLatest = useFetchLatestProduct()

  const [initial, setInitial] = useState<ProductFormValues>(() =>
    product ? toProductForm(product) : emptyProductForm()
  )
  const [values, setValues] = useState(initial)
  const [version, setVersion] = useState(product?.version ?? 0)
  const [title, setTitle] = useState(product?.name ?? texts.titleCreate)
  const [errors, setErrors] = useState<ProductFieldErrors>({})
  const [banner, setBanner] = useState<{
    messageKey: ProductErrorKey
    traceId: string | null
  } | null>(null)
  const [phase, setPhase] = useState<Phase>("input")
  const [changed, setChanged] = useState<ProductFormField[] | null>(null)

  const inFlight = useRef(false)
  const fieldRefs = useRef<Partial<Record<ProductFormField, HTMLElement>>>({})
  const submitRef = useRef<HTMLButtonElement>(null)
  const [focusOn, setFocusOn] = useState<{
    target: ProductFormField | "submit"
  } | null>(null)

  const isSaving = create.isPending || update.isPending
  const dirty = isProductFormDirty(initial, values)
  const guard = useLeaveGuard(
    dirty || unfinishedUploads,
    unfinishedUploads
      ? dirty
        ? texts.leaveBoth
        : texts.leaveUploads
      : undefined
  )

  // Đang gửi thì mọi ô bị khoá và mất focus: chờ mở khoá rồi mới đặt lại.
  useEffect(() => {
    if (!focusOn || isSaving) return
    if (focusOn.target === "submit") submitRef.current?.focus()
    else fieldRefs.current[focusOn.target]?.focus()
  }, [focusOn, isSaving])

  const set = <K extends keyof ProductFormValues>(
    field: K,
    value: ProductFormValues[K]
  ) => {
    if (values[field] === value) return
    setValues((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev))
  }

  const validateField = (field: ProductFormField) => {
    // Lỗi máy chủ báo (trùng tên…) giữ tới khi sửa ô: kiểm tại chỗ không biết được.
    const found = validateProductForm(values, mode)[field]
    if (found) setErrors((prev) => ({ ...prev, [field]: found }))
  }

  const showErrors = (found: ProductFieldErrors) => {
    setErrors(found)
    const first = FIELD_ORDER.find((field) => found[field])
    if (first) setFocusOn({ target: first })
  }

  const handleError = (error: unknown, retry: () => void) => {
    const decision = handleProductError(
      queryClient,
      error,
      product ? "update" : "create",
      {
        productId: product?.id,
        retry,
      }
    )
    switch (decision.kind) {
      case "field":
        // Danh mục vừa bị xoá: bỏ lựa chọn để không gửi lại đúng danh mục đó.
        if (decision.errors.categoryId?.key === "categoryNotFound")
          setValues((prev) => ({ ...prev, categoryId: null }))
        if (decision.unmatched.length > 0)
          setBanner({ messageKey: "validationFailed", traceId: null })
        showErrors(decision.errors)
        return
      case "banner":
        setBanner(decision)
        setFocusOn({ target: "submit" })
        return
      case "conflict":
        setChanged(null)
        setPhase("conflict")
        return
      case "gone":
        onGone?.()
        return
      case "toast":
        setFocusOn({ target: "submit" })
    }
  }

  const send = () => {
    // Chặn gửi lần hai (bấm đúp, Enter liên tiếp) trước khi nút kịp khoá.
    if (inFlight.current) return
    inFlight.current = true
    setBanner(null)
    const handlers = {
      onError: (error: unknown) => handleError(error, send),
      onSettled: () => {
        inFlight.current = false
      },
    }
    if (product) {
      update.mutate(
        { id: product.id, body: buildUpdateBody(values, version) },
        {
          ...handlers,
          onSuccess: (saved) => {
            const next = toProductForm(saved)
            setInitial(next)
            setValues(next)
            setVersion(saved.version)
            setTitle(saved.name)
            setErrors({})
            setChanged(null)
            setPhase("input")
            setFocusOn({ target: "submit" })
            notify.success(texts.saved)
          },
        }
      )
    } else {
      create.mutate(buildCreateBody(values), {
        ...handlers,
        onSuccess: (created) => {
          notify.success(t.products.added)
          guard.release()
          onCreated?.(created)
        },
      })
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (phase !== "input" || isSaving) return
    const found = validateProductForm(values, mode)
    if (Object.keys(found).length > 0) showErrors(found)
    else {
      setErrors({})
      send()
    }
  }

  const loadLatest = async () => {
    if (!product) return
    setPhase("loadingLatest")
    try {
      const latest = await fetchLatest(product.id)
      const next = toProductForm(latest)
      setChanged(diffProductForm(values, next))
      setValues(next)
      setInitial(next)
      setVersion(latest.version)
      setTitle(latest.name)
      setErrors({})
      setBanner(null)
      setPhase("input")
    } catch (error) {
      if (isApiError(error) && error.code === PRODUCT_ERROR_CODES.notFound) {
        onGone?.()
        return
      }
      setPhase("conflict")
      notify.danger(texts.loadLatestFailed, {
        traceId: isApiError(error) ? error.traceId : null,
      })
    }
  }

  const submitLabel = product ? texts.saveEdit : texts.saveCreate
  return (
    <>
      <form noValidate onSubmit={submit} aria-label={title}>
        <BackToList to={backTo} />
        <PageHeader
          title={title}
          actions={
            <>
              <Button asChild variant="secondary">
                <Link to={backTo}>{t.common.cancel}</Link>
              </Button>
              <Button
                ref={submitRef}
                type="submit"
                disabled={isSaving || phase !== "input"}
              >
                {isSaving && (
                  <Loader2Icon
                    aria-hidden
                    className="animate-spin motion-reduce:animate-none"
                  />
                )}
                {isSaving ? texts.saving : submitLabel}
              </Button>
            </>
          }
        />

        <div className="mb-4 flex flex-col gap-3 empty:hidden">
          {phase !== "input" && (
            <InlineBanner
              tone="info"
              title={texts.conflict}
              action={
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={phase === "loadingLatest"}
                  onClick={() => void loadLatest()}
                >
                  {phase === "loadingLatest"
                    ? texts.loadingLatest
                    : texts.loadLatest}
                </Button>
              }
            >
              {texts.conflictHint}
            </InlineBanner>
          )}
          {phase === "input" && changed && (
            <InlineBanner tone="info" title={texts.latestLoaded}>
              {changed.length > 0
                ? texts.changedFields(
                    changed
                      .map((field) => texts.fieldLabels[field])
                      .join(texts.listSeparator)
                  )
                : texts.latestSame}
            </InlineBanner>
          )}
          {banner && (
            <InlineBanner
              tone="danger"
              title={t.products.errors[banner.messageKey]}
              traceId={banner.traceId}
            />
          )}
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <fieldset disabled={isSaving} className="min-w-0">
            <Card title={texts.info}>
              <ProductFormFields
                mode={mode}
                values={values}
                errors={errors}
                categories={categories}
                currentCategory={
                  product && {
                    id: product.categoryId,
                    name: product.categoryName,
                  }
                }
                onChange={set}
                onBlur={validateField}
                register={(field) => (el) => {
                  if (el) fieldRefs.current[field] = el
                }}
              />
            </Card>
          </fieldset>
          <div className="flex min-w-0 flex-col gap-4">
            <Card title={texts.fieldLabels.visible}>
              <div className="flex items-center gap-3">
                <Switch
                  id={visibleId}
                  checked={values.visible}
                  disabled={isSaving}
                  onCheckedChange={(checked) => set("visible", checked)}
                />
                <Label htmlFor={visibleId}>
                  <span className="sr-only">{texts.fieldLabels.visible}: </span>
                  {values.visible ? texts.visibleOn : texts.visibleOff}
                </Label>
              </div>
              {product && (
                <div className="mt-4 text-caption text-ink-2">
                  <p className="break-all">{texts.slug(product.slug)}</p>
                  <p className="mt-1">{texts.slugHint}</p>
                </div>
              )}
            </Card>
            {aside}
          </div>
        </div>
      </form>
      {guard.dialog}
    </>
  )
}
