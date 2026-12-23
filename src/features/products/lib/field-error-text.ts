import { formatNumber, formatVnd } from "@/lib/money"
import { t } from "@/locales"

import type { ProductErrorField, ProductFieldError } from "./types"

/** Lỗi của một ô → câu hiện dưới ô. */
export function productFieldErrorText(
  field: ProductErrorField,
  error: ProductFieldError | undefined
): string | undefined {
  if (!error) return undefined
  const texts = t.products.form.fieldErrors
  const number = field === "price" ? formatVnd : formatNumber
  switch (error.key) {
    case "required":
      return texts.required[field]
    case "tooLong":
      return texts.tooLong(formatNumber(error.max))
    case "min":
      return texts.min(number(error.min))
    case "max":
      return texts.max(number(error.max))
    case "invalidFormat":
      return texts.invalidFormat[field] ?? texts.server
    case "duplicated":
      return texts.duplicated[field] ?? texts.server
    case "categoryNotFound":
      return texts.categoryNotFound
    case "server":
      return error.message ?? texts.server
  }
}
