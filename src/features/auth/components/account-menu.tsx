import { useState } from "react"
import { Loader2Icon, UserRoundIcon } from "lucide-react"
import { useNavigate } from "react-router"

import { paths } from "@/app/paths"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { t } from "@/locales"

import { useMe } from "../api/use-me"
import { accountLabel } from "../lib/session-mapping"
import { useAuthSession } from "../session/use-auth"

/**
 * Khu vực tài khoản cuối thanh bên (DESIGN.md 2.11): tên hiển thị (rỗng → email), menu mở lên trên với email,
 * "Đổi mật khẩu", "Đăng xuất". Đăng xuất chỉ gọi `logout()` — `RequireAuth` lo chuyển trang.
 */
export function AccountMenu() {
  const session = useAuthSession()
  const navigate = useNavigate()
  const { data: account } = useMe()
  const [loggingOut, setLoggingOut] = useState(false)

  if (!account) return null
  const label = accountLabel(account)

  const logout = async () => {
    setLoggingOut(true)
    try {
      await session.logout()
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="h-11 w-full justify-center gap-3 rounded-md px-3 lg:justify-start"
          aria-label={t.nav.account(label)}
          title={label}
        >
          <UserRoundIcon aria-hidden />
          <span className="min-w-0 truncate text-ink max-lg:sr-only">
            {label}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start">
        <div className="truncate px-2 py-1.5 text-caption text-ink-2">
          {account.email}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate(paths.changePassword)}>
          {t.auth.account.changePassword}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={loggingOut}
          onSelect={(event) => {
            // Giữ menu mở để thấy "Đang đăng xuất…"; trang sẽ chuyển khi phiên kết thúc.
            event.preventDefault()
            if (!loggingOut) void logout()
          }}
        >
          {loggingOut && (
            <Loader2Icon
              aria-hidden
              className="animate-spin motion-reduce:animate-none"
            />
          )}
          {loggingOut ? t.auth.account.loggingOut : t.auth.account.logout}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
