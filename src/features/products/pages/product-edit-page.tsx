import { useMemo, useState } from "react"
import { useLocation, useParams } from "react-router"

import { paths } from "@/app/paths"
import { useCategoryTree } from "@/features/categories/api/use-category-tree"
import { isApiError } from "@/lib/api/api-error"
import { t } from "@/locales"
import { NotFoundPage } from "@/pages/not-found-page"

import { useProduct } from "../api/use-product"
import { ProductForm } from "../components/product-form"
import {
  ProductFormSkeleton,
  ProductGone,
  ProductLoadError,
} from "../components/product-page-states"
import { categoryOptions } from "../lib/product-display"
import { PRODUCT_ERROR_CODES } from "../lib/product-errors"
import { parsePositiveInt, readListSearch } from "../lib/product-list-params"

/** Trang /products/:productId. */
export function ProductEditPage() {
  const id = parsePositiveInt(useParams().productId)
  return id === null ? <NotFoundPage /> : <ProductEditor key={id} id={id} />
}

function ProductEditor({ id }: { id: number }) {
  const location = useLocation()
  const { product, error, refetch } = useProduct(id)
  const tree = useCategoryTree()
  const options = useMemo(
    () => (tree.data ? categoryOptions(tree.data) : null),
    [tree.data]
  )
  const [isGone, setIsGone] = useState(false)
  const title = t.products.form.titleEdit
  const backTo = {
    pathname: paths.products,
    search: readListSearch(location.state),
  }

  if (
    isGone ||
    (isApiError(error) && error.code === PRODUCT_ERROR_CODES.notFound)
  )
    return <ProductGone backTo={backTo} />
  if (!product && error)
    return (
      <ProductLoadError
        title={title}
        error={error}
        backTo={backTo}
        onRetry={() => void refetch()}
      />
    )
  if (!options && tree.isError)
    return (
      <ProductLoadError
        title={title}
        message={t.products.form.categoriesFailed}
        error={tree.error}
        backTo={backTo}
        onRetry={() => void tree.refetch()}
      />
    )
  if (!product || !options) return <ProductFormSkeleton title={title} />

  return (
    <ProductForm
      product={product}
      categories={options}
      backTo={backTo}
      onGone={() => setIsGone(true)}
    />
  )
}
