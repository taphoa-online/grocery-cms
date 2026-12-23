import type { AdminProduct, ProductImage } from "../lib/types"

export function makeImage(id: number, sortOrder = 0): ProductImage {
  return { id, url: `/api/images/image-${id}.jpg`, sortOrder }
}

/** Dựng AdminProduct cho test: chỉ cần ghi trường khác mặc định. */
export function makeProduct(
  partial: Partial<Omit<AdminProduct, "stock">> & {
    id: number
    stock?: Partial<AdminProduct["stock"]>
  }
): AdminProduct {
  const { stock, ...rest } = partial
  return {
    categoryId: 1,
    categoryName: "Nuoc ngot",
    name: `Product ${partial.id}`,
    slug: `product-${partial.id}`,
    description: null,
    unit: "lon",
    brand: null,
    sku: `SP${String(partial.id).padStart(6, "0")}`,
    barcode: null,
    price: 10000,
    visible: true,
    version: 0,
    images: [],
    createdAt: "2026-12-01T02:00:00Z",
    updatedAt: "2026-12-01T02:00:00Z",
    ...rest,
    stock: {
      quantity: 50,
      version: 0,
      updatedAt: "2026-12-01T02:00:00Z",
      ...stock,
    },
  }
}
