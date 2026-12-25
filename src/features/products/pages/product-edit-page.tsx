import { useMemo, useState } from "react"
import { useLocation, useParams } from "react-router"

import { paths } from "@/app/paths"
import { useCategoryTree } from "@/features/categories/api/use-category-tree"
import { isApiError } from "@/lib/api/api-error"
import { parsePositiveInt } from "@/lib/list-params"
import { t } from "@/locales"
import { NotFoundPage } from "@/pages/not-found-page"

import { useImageUpload } from "../api/use-image-upload"
import { useProduct } from "../api/use-product"
import { useMarkSaved } from "../api/use-product-mutations"
import { ImageSection } from "../components/image-section"
import { ProductForm } from "../components/product-form"
import {
  ProductFormSkeleton,
  ProductGone,
  ProductLoadError,
} from "../components/product-page-states"
import { StockCard } from "../components/stock-card"
import { StockDialog } from "../components/stock-dialog"
import { categoryOptions } from "../lib/product-display"
import { PRODUCT_ERROR_CODES } from "../lib/product-errors"
import { readListSearch } from "../lib/product-list-params"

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
  const [isEditingStock, setIsEditingStock] = useState(false)
  const markSaved = useMarkSaved()
  const onGone = () => setIsGone(true)
  const upload = useImageUpload(id, { onGone })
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
    <>
      <ProductForm
        product={product}
        categories={options}
        backTo={backTo}
        aside={
          <StockCard product={product} onEdit={() => setIsEditingStock(true)} />
        }
        unfinishedUploads={upload.isUnfinished}
        onGone={onGone}
      />
      <ImageSection product={product} upload={upload} onGone={onGone} />
      {isEditingStock && (
        <StockDialog
          product={product}
          onClose={() => setIsEditingStock(false)}
          onSaved={() => markSaved(id)}
          onGone={onGone}
        />
      )}
    </>
  )
}
