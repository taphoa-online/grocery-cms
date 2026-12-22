/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Gốc API. Dev: "/api" (proxy Vite → backend). Xem .env.example. */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
