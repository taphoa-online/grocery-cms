import { http, HttpResponse } from "msw"
import { setupServer } from "msw/node"

/** Gốc API trong test (khớp test.env của vite.config.ts). */
export const API = "http://api.test/api"

/**
 * Máy chủ API giả dùng chung cho test. Mỗi test tự khai báo handler bằng server.use(...). Có sẵn đúng một handler: thanh bên của
 * mọi trang trong khung đều hỏi số đơn chờ, mặc định là không có đơn nào.
 */
export const server = setupServer(
  http.get(`${API}/admin/orders`, () =>
    HttpResponse.json({
      items: [],
      page: 1,
      size: 1,
      totalItems: 0,
      totalPages: 0,
    })
  )
)
