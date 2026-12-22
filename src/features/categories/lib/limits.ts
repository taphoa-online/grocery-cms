/*
 * Giới hạn theo hợp đồng API (../grocery-backend/docs/api/categories.md). Backend vẫn là nơi kiểm cuối;
 * CMS dùng các số này để kiểm sớm và khoá thao tác trước khi gửi.
 */

/** Tổng số danh mục toàn hệ thống. */
export const MAX_TOTAL = 500

/** Số danh mục con tối đa của một danh mục gốc. */
export const MAX_CHILDREN = 50

/** `AdminCategory.name`: 1–100 đơn vị UTF-16 sau NFC + cắt + gộp khoảng trắng. */
export const NAME_MAX = 100

/** `AdminCategory.description`: ≤ 500 đơn vị UTF-16 sau NFC + cắt đầu cuối. */
export const DESCRIPTION_MAX = 500

/** Từ số con này trở lên, ô "Danh mục cha" báo sắp đầy (DESIGN.md). */
export const CHILD_WARNING_AT = 45
