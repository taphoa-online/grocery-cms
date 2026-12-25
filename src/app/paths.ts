/** Đường dẫn của CMS: tiếng Anh, không dấu, khớp tên API. Nhãn hiển thị lấy từ t.nav. */
export const paths = {
  dashboard: "/",
  categories: "/categories",
  products: "/products",
  productNew: "/products/new",
  /** Mẫu route; tạo đường dẫn bằng `productEditPath(id)`. */
  productEdit: "/products/:productId",
  orders: "/orders",
  /** Mẫu route; tạo đường dẫn bằng `orderDetailPath(id)`. */
  orderDetail: "/orders/:orderId",
  login: "/login",
  changePassword: "/account/password",
} as const

export const productEditPath = (id: number) => `/products/${id}`

export const orderDetailPath = (id: number) => `/orders/${id}`
