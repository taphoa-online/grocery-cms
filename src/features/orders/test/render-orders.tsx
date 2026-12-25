import { fakeAuthServer } from "@/features/auth/test/fake-auth-server"
import {
  renderWithAuth,
  type RenderWithAuthOptions,
} from "@/features/auth/test/render-with-auth"

/** Dựng cả app (khung trang, router, phiên đã đăng nhập) tại `path`. */
export function renderOrders(
  path = "/orders",
  options: Omit<RenderWithAuthOptions, "path"> = {}
) {
  const auth = fakeAuthServer({ signedIn: true })
  return { auth, ...renderWithAuth({ path, ...options }) }
}
