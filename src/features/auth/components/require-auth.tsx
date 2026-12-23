import { Navigate, Outlet, useLocation } from "react-router"

import { paths } from "@/app/paths"

import { buildLoginRedirect } from "../lib/return-to"
import { useAuth } from "../session/use-auth"

/**
 * Chặn route quản trị (FR-010). Nơi **duy nhất** chuyển trang khi phiên kết thúc (research R7): đăng xuất, hết
 * phiên, tab khác đăng xuất đều chỉ đổi trạng thái, component này chuyển tới trang đăng nhập.
 * `restoring` / `unreachable` do `AuthGate` ở gốc app lo; ở đây không render trang con khi chưa có thẻ.
 */
export function RequireAuth() {
  const auth = useAuth()
  const location = useLocation()

  if (auth.status === "signed-in") return <Outlet />
  if (auth.status !== "signed-out") return null

  const to = buildLoginRedirect(location, {
    loginPath: paths.login,
    homePath: paths.dashboard,
    reason: auth.reason,
  })
  return <Navigate replace to={to} state={{ notice: auth.reason }} />
}
