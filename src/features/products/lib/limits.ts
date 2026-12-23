/*
 * Giới hạn theo hợp đồng API (../grocery-backend/docs/api/products.md). Backend vẫn là nơi kiểm cuối; CMS dùng
 * các số này để kiểm sớm. Độ dài đếm theo đơn vị UTF-16 sau chuẩn hoá.
 */

export const NAME_MAX = 200
export const UNIT_MAX = 30
export const SKU_MAX = 50
export const BRAND_MAX = 100
export const DESCRIPTION_MAX = 5000

export const PRICE_MIN = 1
export const PRICE_MAX = 1_000_000_000

export const STOCK_MIN = 0
export const STOCK_MAX = 1_000_000

/** Danh sách: cỡ trang cố định, từ khoá và số trang tối đa backend nhận. */
export const PAGE_SIZE = 20
export const PAGE_MAX = 100_000
export const QUERY_MAX = 100

export const IMAGE_MAX_COUNT = 8
/** 5MB như backend (Spring: 1MB = 1024 × 1024 byte). */
export const IMAGE_MAX_BYTES = 5_242_880
