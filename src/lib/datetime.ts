/** Múi giờ hiển thị của CMS: API trả UTC, người dùng đọc giờ Việt Nam. */
export const DISPLAY_TIME_ZONE = "Asia/Ho_Chi_Minh"

type Parts = {
  day: string
  month: string
  year: string
  hour: string
  minute: string
}

const formatters = new Map<string, Intl.DateTimeFormat>()

function partsIn(date: Date, timeZone: string): Parts {
  let formatter = formatters.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
    formatters.set(timeZone, formatter)
  }
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    formatter.formatToParts(date).find((p) => p.type === type)?.value ?? ""
  return {
    day: get("day"),
    month: get("month"),
    year: get("year"),
    hour: get("hour"),
    minute: get("minute"),
  }
}

/**
 * Thời điểm cập nhật → chữ ngắn cho cột bảng + chữ đầy đủ cho tooltip/`<time title>`, theo giờ `timeZone`.
 * Ngắn: cùng ngày với `now` → "09:30"; cùng năm → "21/12"; khác năm → "21/12/2025".
 * Đầy đủ: "09:30 21/12/2026". Chuỗi không đọc được → `null`. `now` truyền vào để hàm thuần.
 */
export function formatUpdatedAt(
  iso: string | null | undefined,
  now: Date,
  timeZone: string = DISPLAY_TIME_ZONE
): { short: string; full: string } | null {
  if (!iso) return null
  const time = Date.parse(iso)
  if (Number.isNaN(time) || Number.isNaN(now.getTime())) return null

  const at = partsIn(new Date(time), timeZone)
  const today = partsIn(now, timeZone)
  const hm = `${at.hour}:${at.minute}`
  const dm = `${at.day}/${at.month}`
  const full = `${hm} ${dm}/${at.year}`

  if (at.year !== today.year) return { short: `${dm}/${at.year}`, full }
  if (at.month === today.month && at.day === today.day)
    return { short: hm, full }
  return { short: dm, full }
}

/** Giờ trong ngày "HH:mm" theo giờ `timeZone` (vd. giờ thử lại khi tạm khoá đăng nhập). Không hợp lệ → null. */
export function formatTimeOfDay(
  at: number | Date,
  timeZone: string = DISPLAY_TIME_ZONE
): string | null {
  const date = typeof at === "number" ? new Date(at) : at
  if (Number.isNaN(date.getTime())) return null
  const parts = partsIn(date, timeZone)
  return `${parts.hour}:${parts.minute}`
}
