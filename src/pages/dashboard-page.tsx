import { Link } from "react-router"

import { paths } from "@/app/paths"
import { PageHeader } from "@/components/layout/page-header"
import { EmptyState } from "@/components/patterns/empty-state"
import { Button } from "@/components/ui/button"
import { t } from "@/locales"

/** Tổng quan: chỉ dựng khung. Số liệu chờ BA chốt và có API sản phẩm/đơn hàng. */
export function DashboardPage() {
  return (
    <>
      <PageHeader title={t.dashboard.title} />
      <EmptyState
        title={t.dashboard.emptyTitle}
        description={t.dashboard.emptyDescription}
        action={
          <Button asChild>
            <Link to={paths.categories}>{t.dashboard.goToCategories}</Link>
          </Button>
        }
      />
    </>
  )
}
