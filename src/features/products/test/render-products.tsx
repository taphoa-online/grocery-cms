import { fakeAuthServer } from "@/features/auth/test/fake-auth-server"
import { renderWithAuth } from "@/features/auth/test/render-with-auth"
import { makeRoot } from "@/features/categories/test/category-fixtures"

/** Cây danh mục mẫu: "Do uong" có con "Nuoc ngot" (id 1), "Bia" (id 2, đang ẩn); gốc "Gia vi" đang ẩn. */
export const sampleCategories = () => [
  makeRoot({ id: 10, name: "Do uong" }, [
    { id: 1, name: "Nuoc ngot" },
    { id: 2, name: "Bia", visible: false },
  ]),
  makeRoot({ id: 20, name: "Gia vi", visible: false }, [
    { id: 21, name: "Nuoc mam" },
  ]),
]

/** Dựng cả app (khung trang, router, phiên đã đăng nhập) tại `path`. */
export function renderProducts(path = "/products") {
  const auth = fakeAuthServer({ signedIn: true })
  return { auth, ...renderWithAuth({ path }) }
}
