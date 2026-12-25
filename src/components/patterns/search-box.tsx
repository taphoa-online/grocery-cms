import { useEffect, useEffectEvent, useState } from "react"
import { SearchIcon } from "lucide-react"

import { Input } from "@/components/ui/input"
import { normalizeQuery, QUERY_MAX } from "@/lib/list-params"

export const SEARCH_DELAY_MS = 300

/**
 * Ô tìm: giữ chữ đang gõ riêng, báo ra ngoài sau 300ms ngừng gõ hoặc khi bấm Enter. Từ khoá trên đường dẫn đổi
 * từ nơi khác (nút quay lại, link) thì ô theo; đổi do chính ô này gửi thì giữ nguyên chữ đang gõ tiếp.
 */
export function SearchBox({
  label,
  value,
  onSearch,
}: {
  label: string
  value: string
  onSearch: (q: string) => void
}) {
  const [text, setText] = useState(value)
  const [seen, setSeen] = useState(value)
  const [sent, setSent] = useState(value)
  if (value !== seen) {
    setSeen(value)
    if (value !== sent) {
      setText(value)
      setSent(value)
    }
  }

  const send = () => {
    const q = normalizeQuery(text)
    if (q === sent) return
    setSent(q)
    onSearch(q)
  }
  const sendLatest = useEffectEvent(send)
  useEffect(() => {
    const timer = setTimeout(() => sendLatest(), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [text])

  return (
    <form
      role="search"
      className="relative min-w-0 md:w-80"
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
    >
      <SearchIcon
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-2"
      />
      <Input
        type="search"
        aria-label={label}
        placeholder={label}
        maxLength={QUERY_MAX}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="pl-9"
      />
    </form>
  )
}
