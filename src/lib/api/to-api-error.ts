import { CLIENT_ERROR_CODES, isApiError } from "@/lib/api/api-error"

import type { ApiErrorLike } from "./category-errors"

/** Lỗi bất kỳ từ mutation → ApiErrorLike; lỗi không phải ApiError (lỗi lập trình) coi như UNKNOWN. */
export function toApiErrorLike(error: unknown): ApiErrorLike {
  if (isApiError(error)) return error
  return {
    status: 0,
    code: CLIENT_ERROR_CODES.unknown,
    fieldErrors: [],
    traceId: null,
  }
}
