// Chạy trước mỗi file test: thêm matcher DOM (toBeInTheDocument…) và dọn DOM sau mỗi test.
import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"

afterEach(() => {
  cleanup()
})
