// Chạy trước mỗi file test: thêm matcher DOM (toBeInTheDocument…), bật API giả (MSW) và dọn sau mỗi test.
import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { afterAll, afterEach, beforeAll } from "vitest"

import { server } from "@/test/msw-server"

// Request không có handler → lỗi ngay, để test không vô tình gọi mạng thật.
beforeAll(() => server.listen({ onUnhandledFrame: "error" }))

afterEach(() => {
  cleanup()
  server.resetHandlers()
})

afterAll(() => server.close())
