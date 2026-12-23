import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

/** Địa chỉ API giả trong test; MSW chặn mọi request tới đây (src/test/msw-server.ts). */
const TEST_API_BASE_URL = "http://api.test/api"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    // Dev: trình duyệt gọi /api cùng origin, Vite chuyển tiếp sang backend → không vướng CORS.
    proxy: {
      "/api": { target: "http://localhost:8080", changeOrigin: true },
    },
  },
  test: {
    environment: "jsdom",
    // Trang test cùng origin với API giả (giống dev: /api cùng origin qua proxy) → không có CORS preflight.
    environmentOptions: { jsdom: { url: "http://api.test/" } },
    setupFiles: "./src/test/setup.ts",
    // Dài hơn vài lần `asyncUtilTimeout` (setup.ts) để lỗi báo đúng phần tử không tìm thấy, không báo hết giờ.
    testTimeout: 15_000,
    env: { VITE_API_BASE_URL: TEST_API_BASE_URL },
  },
})
