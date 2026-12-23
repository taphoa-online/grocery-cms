import { useEffect, useState } from "react"

// setTimeout tràn số khi quá ~24,8 ngày → chia nhỏ.
const MAX_TIMEOUT_MS = 2_147_483_647

/**
 * Khoá còn hiệu lực không, tự render lại đúng lúc hết khoá (US4 kịch bản 2: nút tự mở, banner tự tắt, không cần
 * tải lại trang). `until` null → không khoá.
 */
export function useLockActive(until: number | null): boolean {
  const [expiredUntil, setExpiredUntil] = useState<number | null>(null)

  useEffect(() => {
    if (until === null) return
    let timer: ReturnType<typeof setTimeout>
    const schedule = () => {
      const remaining = until - Date.now()
      if (remaining <= 0) {
        setExpiredUntil(until)
        return
      }
      timer = setTimeout(schedule, Math.min(remaining, MAX_TIMEOUT_MS))
    }
    schedule()
    return () => clearTimeout(timer)
  }, [until])

  return until !== null && expiredUntil !== until
}
