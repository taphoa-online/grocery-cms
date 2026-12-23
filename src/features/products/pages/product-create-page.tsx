import { useMemo } from "react"
import { useLocation, useNavigate } from "react-router"

import { paths, productEditPath } from "@/app/paths"
import { useCategoryTree } from "@/features/categories/api/use-category-tree"
import { t } from "@/locales"

import { ProductForm } from "../components/product-form"
import {
  NoCategoryYet,
  ProductFormSkeleton,
  ProductLoadError,
} from "../components/product-page-states"
import { categoryOptions } from "../lib/product-display"
import { readListSearch } from "../lib/product-list-params"

/** Trang /products/new. Tạo xong sang trang sửa để thêm ảnh. */
export function ProductCreatePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const tree = useCategoryTree()
  const options = useMemo(
    () => (tree.data ? categoryOptions(tree.data) : null),
    [tree.data]
  )
  const title = t.products.form.titleCreate
  const backTo = {
    pathname: paths.products,
    search: readListSearch(location.state),
  }

  if (!options)
    return tree.isError ? (
      <ProductLoadError
        title={title}
        message={t.products.form.categoriesFailed}
        error={tree.error}
        backTo={backTo}
        onRetry={() => void tree.refetch()}
      />
    ) : (
      <ProductFormSkeleton title={title} />
    )
  if (options.length === 0) return <NoCategoryYet backTo={backTo} />

  return (
    <>
      <ProductForm
        categories={options}
        backTo={backTo}
        onCreated={(created) =>
          // Thay trang tạo trong lịch sử: nút quay lại không mở lại form đã gửi (FR-013).
          void navigate(productEditPath(created.id), {
            replace: true,
            state: location.state as unknown,
          })
        }
      />
      <p className="mt-4 text-body text-ink-2">
        {t.products.form.imagesAfterCreate}
      </p>
    </>
  )
}
