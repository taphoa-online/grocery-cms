import type { ReactNode } from "react"
import {
  FolderTree,
  LayoutDashboard,
  Package,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react"
import { NavLink, Outlet } from "react-router"

import { paths } from "@/app/paths"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { t } from "@/locales"

type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  /** true: chỉ sáng khi đúng đường dẫn (Tổng quan "/" không sáng ở mọi trang). */
  end?: boolean
}

const NAV_ITEMS: NavItem[] = [
  {
    to: paths.dashboard,
    label: t.nav.dashboard,
    icon: LayoutDashboard,
    end: true,
  },
  { to: paths.categories, label: t.nav.categories, icon: FolderTree },
  { to: paths.products, label: t.nav.products, icon: Package },
  { to: paths.orders, label: t.nav.orders, icon: ShoppingBag },
]

/** Vùng nội dung chính: đích của "Bỏ qua tới nội dung" và nơi nhận focus khi phần tử đang focus biến mất. */
export const MAIN_CONTENT_ID = "main"

/**
 * Khung trang CMS (DESIGN.md 2.2): thanh bên 240px (dưới 1024px thu thành icon), nội dung căn trái
 * rộng tối đa 1200px, đệm 32px. Mục đang chọn: nền brand-50, chữ brand-800, vạch trái 3px brand-600.
 * `sidebarFooter`: khối cuối thanh bên (khu vực tài khoản, DESIGN.md 2.11) — truyền từ routes để khung trang
 * không phụ thuộc tính năng đăng nhập. `navBadges`: phần thêm cuối mục, theo đường dẫn của mục (vd. số đơn chờ).
 */
export function AppShell({
  sidebarFooter,
  navBadges = {},
}: {
  sidebarFooter?: ReactNode
  navBadges?: Partial<Record<string, ReactNode>>
}) {
  return (
    <TooltipProvider>
      <div className="flex min-h-svh bg-canvas text-ink">
        <a
          href={`#${MAIN_CONTENT_ID}`}
          className="sr-only rounded-md bg-canvas px-3 py-2 text-body-strong text-primary focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:outline-2 focus:outline-ring"
        >
          {t.nav.skipToContent}
        </a>

        <aside className="sticky top-0 flex h-svh w-16 shrink-0 flex-col border-r border-hairline lg:w-60">
          <div className="flex h-16 items-center px-5">
            <span className="sr-only text-section-title text-ink lg:not-sr-only">
              {t.app.name}
            </span>
          </div>
          <nav aria-label={t.nav.label} className="px-3">
            <ul className="flex flex-col gap-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className="relative flex h-9 items-center gap-3 rounded-md px-3 text-body-strong text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:bg-brand-50 aria-[current=page]:text-brand-800 aria-[current=page]:shadow-[inset_3px_0_0_var(--color-brand-600)]"
                  >
                    <Icon className="size-4 shrink-0" aria-hidden />
                    <span className="sr-only lg:not-sr-only">{label}</span>
                    {navBadges[to]}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          {sidebarFooter && (
            <div className="mt-auto border-t border-hairline p-3">
              {sidebarFooter}
            </div>
          )}
        </aside>

        <main
          id={MAIN_CONTENT_ID}
          tabIndex={-1}
          className="min-w-0 flex-1 px-8 py-8 outline-none"
        >
          <div className="max-w-[1200px]">
            <Outlet />
          </div>
        </main>
        <Toaster />
      </div>
    </TooltipProvider>
  )
}
