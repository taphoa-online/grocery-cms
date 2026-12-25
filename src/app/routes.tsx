import type { RouteObject } from "react-router"

import { paths } from "@/app/paths"
import { AppShell } from "@/components/layout/app-shell"
import { AccountMenu } from "@/features/auth/components/account-menu"
import { RequireAuth } from "@/features/auth/components/require-auth"
import { PendingOrderBadge } from "@/features/orders/components/pending-order-badge"
import { DashboardPage } from "@/pages/dashboard-page"
import { ErrorPage } from "@/pages/error-page"
import { NotFoundPage } from "@/pages/not-found-page"

/**
 * Toàn bộ route của CMS khai báo tại đây. Trang tính năng tải lười (`lazy`): thư viện riêng của trang (vd.
 * kéo thả ở Danh mục) không nằm trong gói tải lần đầu.
 * `lazy` viết dạng hàm: dạng object bị react-router sửa tại chỗ sau khi tải, router thứ hai dùng chung
 * `routes` (test) sẽ mất trang.
 * Hai tầng ErrorBoundary: trang lỗi thì thanh bên vẫn còn (tầng trong); chỉ khi chính khung trang
 * lỗi mới thay cả màn hình (tầng ngoài).
 * Trang đăng nhập ngoài khung; mọi route trong khung (kể cả 404) nằm dưới `RequireAuth`.
 */
export const routes: RouteObject[] = [
  {
    path: paths.login,
    ErrorBoundary: ErrorPage,
    lazy: async () => ({
      Component: (await import("@/features/auth/pages/login-page")).LoginPage,
    }),
  },
  {
    Component: RequireAuth,
    ErrorBoundary: ErrorPage,
    children: [
      {
        path: paths.dashboard,
        element: (
          <AppShell
            sidebarFooter={<AccountMenu />}
            navBadges={{ [paths.orders]: <PendingOrderBadge /> }}
          />
        ),
        ErrorBoundary: ErrorPage,
        children: [
          {
            ErrorBoundary: ErrorPage,
            children: [
              { index: true, Component: DashboardPage },
              {
                path: paths.categories,
                lazy: async () => ({
                  Component: (
                    await import("@/features/categories/pages/categories-page")
                  ).CategoriesPage,
                }),
              },
              {
                path: paths.products,
                lazy: async () => ({
                  Component: (
                    await import("@/features/products/pages/products-page")
                  ).ProductsPage,
                }),
              },
              {
                path: paths.productNew,
                lazy: async () => ({
                  Component: (
                    await import("@/features/products/pages/product-create-page")
                  ).ProductCreatePage,
                }),
              },
              {
                path: paths.productEdit,
                lazy: async () => ({
                  Component: (
                    await import("@/features/products/pages/product-edit-page")
                  ).ProductEditPage,
                }),
              },
              {
                path: paths.orders,
                lazy: async () => ({
                  Component: (
                    await import("@/features/orders/pages/orders-page")
                  ).OrdersPage,
                }),
              },
              {
                path: paths.orderDetail,
                lazy: async () => ({
                  Component: (
                    await import("@/features/orders/pages/order-detail-page")
                  ).OrderDetailPage,
                }),
              },
              {
                path: paths.changePassword,
                lazy: async () => ({
                  Component: (
                    await import("@/features/auth/pages/change-password-page")
                  ).ChangePasswordPage,
                }),
              },
              { path: "*", Component: NotFoundPage },
            ],
          },
        ],
      },
    ],
  },
]
