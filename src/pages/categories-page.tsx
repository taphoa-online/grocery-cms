import { PageHeader } from "@/components/layout/page-header"
import { t } from "@/locales"

/** Chỗ giữ route; màn hình thật làm ở feature quản lý danh mục (src/features/categories). */
export function CategoriesPage() {
  return (
    <>
      <PageHeader title={t.categories.title} />
      <p className="text-body text-ink-2">{t.categories.comingSoon}</p>
    </>
  )
}
