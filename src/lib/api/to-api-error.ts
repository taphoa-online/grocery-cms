import {
  CLIENT_ERROR_CODES,
  isApiError,
  type ApiError,
} from "@/lib/api/api-error"

/** Phần của ApiError mà hàm cần — test truyền object thường. */
export type ApiErrorLike = Pick<
  ApiError,
  "status" | "code" | "fieldErrors" | "traceId"
>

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
