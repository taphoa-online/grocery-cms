// Chạy trước mỗi file test: thêm matcher DOM (toBeInTheDocument…), bật API giả (MSW) và dọn sau mỗi test.
import "@testing-library/jest-dom/vitest"
import { cleanup, configure } from "@testing-library/react"
import { toast } from "sonner"
import { afterAll, afterEach, beforeAll } from "vitest"

import { server } from "@/test/msw-server"

// Mặc định chỉ chờ 1 giây: test dựng cả app (trang tải bằng lazy) hết giờ khi máy hoặc CI đang tải nặng.
configure({ asyncUtilTimeout: 4000 })

// jsdom chưa có ResizeObserver (Radix Switch đo kích thước bằng nó). Bản giả không làm gì là đủ cho test.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// Request không có handler → lỗi ngay, để test không vô tình gọi mạng thật.
beforeAll(() => server.listen({ onUnhandledFrame: "error" }))

afterEach(() => {
  cleanup()
  server.resetHandlers()
  // sonner giữ toast ở biến toàn cục và phát lại cho Toaster mới: dọn để test sau không thấy toast cũ.
  toast.dismiss()
})

afterAll(() => server.close())
