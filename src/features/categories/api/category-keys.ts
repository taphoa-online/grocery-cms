/** Query key của danh mục (contracts/category-api.md). Mutation thành công → invalidate `all`. */
export const categoryKeys = {
  all: ["categories"] as const,
  tree: () => [...categoryKeys.all, "tree"] as const,
  detail: (id: number) => [...categoryKeys.all, "detail", id] as const,
  /** mutationKey của sắp xếp — đếm số lượt đang chờ để chỉ invalidate ở lượt cuối. */
  reorder: () => [...categoryKeys.all, "reorder"] as const,
}
