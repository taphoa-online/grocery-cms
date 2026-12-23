/**
 * Gộp các lời gọi trùng nhau: trong lúc `fn` đang chạy, mọi `run()` nhận chung một promise; xong (kể cả lỗi) thì
 * lần `run()` sau chạy lại từ đầu. Dùng cho gia hạn thẻ: nhiều request cùng 401 → một lần `/refresh` (FR-014).
 */
export function createSingleFlight<T>(fn: () => Promise<T>) {
  let current: Promise<T> | null = null
  return {
    run(): Promise<T> {
      if (current) return current
      const promise = fn().finally(() => {
        if (current === promise) current = null
      })
      current = promise
      return promise
    },
    isRunning: () => current !== null,
  }
}
