import { useId, type ReactNode } from "react"

import { CharCounter, FieldFooter } from "@/components/patterns/char-counter"
import { describedBy, FieldMessage } from "@/components/patterns/field-message"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { formatNumber, parseIntegerInput } from "@/lib/money"
import { normalizeMultiline, normalizeText, utf16Length } from "@/lib/text"
import { cn } from "@/lib/utils"
import { t } from "@/locales"

import { productFieldErrorText } from "../lib/field-error-text"
import {
  BRAND_MAX,
  DESCRIPTION_MAX,
  NAME_MAX,
  SKU_MAX,
  UNIT_MAX,
} from "../lib/limits"
import type { CategoryOption } from "../lib/product-display"
import { normalizeSku } from "../lib/product-form"
import type {
  ProductFieldErrors,
  ProductFormField,
  ProductFormMode,
  ProductFormValues,
} from "../lib/types"

type ControlProps = {
  id: string
  required: boolean | undefined
  "aria-invalid": true | undefined
  "aria-describedby": string | undefined
}

/** Nhãn, ô nhập, câu lỗi, gợi ý và bộ đếm của một ô. */
export function Field({
  label,
  required,
  error,
  hint,
  counter,
  className,
  children,
}: {
  label: string
  required?: boolean
  error?: string
  hint?: string
  counter?: { count: number; max: number }
  className?: string
  children: (props: ControlProps) => ReactNode
}) {
  const id = useId()
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label htmlFor={id} className="gap-1">
        {label}
        {required && (
          <span aria-hidden className="text-danger-fg">
            *
          </span>
        )}
      </Label>
      {children({
        id,
        required,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy(
          error && `${id}-error`,
          hint && `${id}-hint`,
          counter && `${id}-counter`
        ),
      })}
      {(error || hint || counter) && (
        <FieldFooter>
          <div className="flex min-w-0 flex-col gap-1">
            <FieldMessage id={`${id}-error`} text={error} />
            {hint && (
              <p id={`${id}-hint`} className="text-caption text-ink-2">
                {hint}
              </p>
            )}
          </div>
          {counter && <CharCounter id={`${id}-counter`} {...counter} />}
        </FieldFooter>
      )}
    </div>
  )
}

/** Các ô của khối "Thông tin". Không giữ state: giá trị và lỗi do ProductForm truyền vào. */
export function ProductFormFields({
  mode,
  values,
  errors,
  categories,
  currentCategory,
  onChange,
  onBlur,
  register,
}: {
  mode: ProductFormMode
  values: ProductFormValues
  errors: ProductFieldErrors
  categories: readonly CategoryOption[]
  /** Danh mục đang gắn với sản phẩm: vẫn hiện tên khi cây danh mục không còn nó. */
  currentCategory?: { id: number; name: string }
  onChange: <K extends keyof ProductFormValues>(
    field: K,
    value: ProductFormValues[K]
  ) => void
  onBlur: (field: ProductFormField) => void
  register: (field: ProductFormField) => (el: HTMLElement | null) => void
}) {
  const texts = t.products.form
  const error = (field: ProductFormField) =>
    productFieldErrorText(field, errors[field])

  const text = (
    field: "name" | "unit" | "sku" | "barcode" | "brand",
    options: { max?: number; required?: boolean; hint?: string } = {},
    inputProps: React.ComponentProps<"input"> = {}
  ) => (
    <Field
      label={texts.fieldLabels[field]}
      required={options.required}
      error={error(field)}
      hint={options.hint}
      counter={
        options.max === undefined
          ? undefined
          : {
              count: utf16Length(normalizeText(values[field])),
              max: options.max,
            }
      }
    >
      {(props) => (
        <Input
          {...props}
          ref={register(field)}
          value={values[field]}
          onChange={(e) => onChange(field, e.target.value)}
          onBlur={() => onBlur(field)}
          autoComplete="off"
          {...inputProps}
        />
      )}
    </Field>
  )

  // Rời ô thì viết lại số cho dễ đọc ("10000" → "10.000"); chữ không hiểu được thì để nguyên cho người dùng sửa.
  const number = (field: "price" | "stock") => (
    <Field
      label={texts.fieldLabels[field]}
      required={field === "price"}
      error={error(field)}
      hint={field === "stock" ? texts.stockHint : undefined}
    >
      {(props) => (
        <div className="relative">
          <Input
            {...props}
            ref={register(field)}
            inputMode="numeric"
            autoComplete="off"
            className={cn("tabular-nums", field === "price" && "pr-8")}
            value={values[field]}
            onChange={(e) => onChange(field, e.target.value)}
            onBlur={() => {
              const parsed = parseIntegerInput(values[field], {
                currency: field === "price",
              })
              if (parsed.kind === "ok")
                onChange(field, formatNumber(parsed.value))
              onBlur(field)
            }}
          />
          {field === "price" && (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-ink-2"
            >
              {texts.currency}
            </span>
          )}
        </div>
      )}
    </Field>
  )

  const isKnown = categories.some((c) => c.id === values.categoryId)

  return (
    <div className="flex flex-col gap-5">
      {text("name", { max: NAME_MAX, required: true })}
      <div className="grid gap-5 md:grid-cols-2">
        <Field
          label={texts.fieldLabels.categoryId}
          required
          error={error("categoryId")}
        >
          {(props) => (
            <NativeSelect
              {...props}
              ref={register("categoryId")}
              value={values.categoryId ?? ""}
              onChange={(e) =>
                onChange(
                  "categoryId",
                  e.target.value === "" ? null : Number(e.target.value)
                )
              }
              onBlur={() => onBlur("categoryId")}
            >
              <option value="" disabled>
                {texts.categoryPlaceholder}
              </option>
              {values.categoryId !== null && !isKnown && (
                <option value={values.categoryId}>
                  {currentCategory?.id === values.categoryId
                    ? currentCategory.name
                    : t.products.filters.categoryGone}
                </option>
              )}
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {t.products.categoryOption(c.name, c.depth, c.hidden)}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        {text("unit", {
          max: UNIT_MAX,
          required: true,
          hint: texts.unitHint,
        })}
        {number("price")}
        {mode === "create" ? (
          number("stock")
        ) : (
          <div className="max-md:hidden" />
        )}
        {text(
          "sku",
          {
            max: SKU_MAX,
            required: mode === "edit",
            hint: mode === "create" ? texts.skuHint : undefined,
          },
          {
            onBlur: () => {
              onChange("sku", normalizeSku(values.sku))
              onBlur("sku")
            },
          }
        )}
        {text("barcode", { hint: texts.barcodeHint }, { inputMode: "numeric" })}
      </div>
      {text("brand", { max: BRAND_MAX })}
      <Field
        label={texts.fieldLabels.description}
        error={error("description")}
        hint={texts.descriptionHint}
        counter={{
          count: utf16Length(normalizeMultiline(values.description) ?? ""),
          max: DESCRIPTION_MAX,
        }}
      >
        {(props) => (
          <Textarea
            {...props}
            ref={register("description")}
            value={values.description}
            onChange={(e) => onChange("description", e.target.value)}
            onBlur={() => onBlur("description")}
          />
        )}
      </Field>
    </div>
  )
}
