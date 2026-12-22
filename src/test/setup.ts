// Chạy trước mỗi file test: thêm matcher DOM (toBeInTheDocument…), bật API giả (MSW) và dọn sau mỗi test.
import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { toast } from "sonner"
import { afterAll, afterEach, beforeAll } from "vitest"

import { server } from "@/test/msw-server"

// Request không có handler → lỗi ngay, để test không vô tình gọi mạng thật.
beforeAll(() => server.listen({ onUnhandledFrame: "error" }))

afterEach(() => {
  cleanup()
  server.resetHandlers()
  // sonner giữ toast ở biến toàn cục và phát lại cho Toaster mới: dọn để test sau không thấy toast cũ.
  toast.dismiss()
})

afterAll(() => server.close())
