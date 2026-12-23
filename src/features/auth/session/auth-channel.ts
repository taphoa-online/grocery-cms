import type { AuthChannelMessage } from "../lib/channel-message"

export const AUTH_CHANNEL_NAME = "grocery-cms-auth"

/** Kênh giữa các tab (research R10). Tin nhận về để thô (`unknown`) — nơi nhận lọc bằng parseAuthChannelMessage. */
export type AuthChannel = {
  post(message: AuthChannelMessage): void
  subscribe(listener: (data: unknown) => void): () => void
  close(): void
}

/**
 * Kênh `BroadcastChannel` cho đồng bộ đăng xuất giữa các tab. Trình duyệt không có `BroadcastChannel` → kênh
 * rỗng (bỏ đồng bộ tab, mỗi tab tự hết phiên ở lần gia hạn kế tiếp).
 */
export function createAuthChannel(
  name: string = AUTH_CHANNEL_NAME,
  // `null` = môi trường không có BroadcastChannel (truyền `undefined` sẽ rơi về giá trị mặc định).
  Ctor: typeof BroadcastChannel | null = globalThis.BroadcastChannel ?? null
): AuthChannel {
  if (!Ctor) return { post() {}, subscribe: () => () => {}, close() {} }

  const channel = new Ctor(name)
  const listeners = new Set<(data: unknown) => void>()
  channel.onmessage = (event: MessageEvent) => {
    listeners.forEach((listener) => listener(event.data))
  }
  return {
    post: (message) => channel.postMessage(message),
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    close() {
      listeners.clear()
      channel.close()
    },
  }
}
