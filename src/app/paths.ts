/** Đường dẫn của CMS: tiếng Anh, không dấu, khớp tên API. Nhãn hiển thị lấy từ t.nav. */
export const paths = {
  dashboard: "/",
  categories: "/categories",
  products: "/products",
  productNew: "/products/new",
  /** Mẫu route; tạo đường dẫn bằng `productEditPath(id)`. */
  productEdit: "/products/:productId",
  login: "/login",
  changePassword: "/account/password",
} as const

export const productEditPath = (id: number) => `/products/${id}`
