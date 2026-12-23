import type { AuthChannel } from "../session/auth-channel"

/** Nhiều "tab" giả dùng chung một kênh trong bộ nhớ: tin một tab gửi đi tới mọi tab khác (không tới chính nó). */
export function createFakeChannelHub() {
  const tabs = new Set<Set<(data: unknown) => void>>()
  return {
    channel(): AuthChannel {
      const listeners = new Set<(data: unknown) => void>()
      tabs.add(listeners)
      return {
        post(message) {
          for (const other of tabs)
            if (other !== listeners) other.forEach((fn) => fn(message))
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
        close() {
          tabs.delete(listeners)
        },
      }
    },
  }
}
