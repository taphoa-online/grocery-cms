import { setupServer } from "msw/node"

/** Máy chủ API giả dùng chung cho test. Mỗi test tự khai báo handler bằng server.use(...). */
export const server = setupServer()

/** Gốc API trong test (khớp test.env của vite.config.ts). */
export const API = "http://api.test/api"
