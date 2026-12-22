import type { RouteObject } from "react-router"

import { paths } from "@/app/paths"
import { AppShell } from "@/components/layout/app-shell"
import { CategoriesPage } from "@/features/categories/pages/categories-page"
import { DashboardPage } from "@/pages/dashboard-page"
import { ErrorPage } from "@/pages/error-page"
import { NotFoundPage } from "@/pages/not-found-page"

/**
 * Toàn bộ route của CMS khai báo tại đây.
 * Hai tầng ErrorBoundary: trang lỗi thì thanh bên vẫn còn (tầng trong); chỉ khi chính khung trang
 * lỗi mới thay cả màn hình (tầng ngoài).
 */
export const routes: RouteObject[] = [
  {
    path: paths.dashboard,
    Component: AppShell,
    ErrorBoundary: ErrorPage,
    children: [
      {
        ErrorBoundary: ErrorPage,
        children: [
          { index: true, Component: DashboardPage },
          { path: paths.categories, Component: CategoriesPage },
          { path: "*", Component: NotFoundPage },
        ],
      },
    ],
  },
]
