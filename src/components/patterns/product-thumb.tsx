import { useState } from "react"
import { ImageIcon } from "lucide-react"

import { resolveAssetUrl } from "@/lib/asset-url"
import { env } from "@/lib/env"
import { cn } from "@/lib/utils"

function ThumbImage({
  src,
  alt,
  className,
}: {
  src: string
  alt: string
  className: string
}) {
  const [failed, setFailed] = useState(false)
  if (failed) return <ThumbFallback alt={alt} className={className} />
  return (
    <img
      src={src}
      alt={alt}
      // API chỉ có tệp gốc (tới 5MB): chỉ tải ảnh gần vùng nhìn thấy (research R15).
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn(className, "object-contain")}
    />
  )
}

function ThumbFallback({ alt, className }: { alt: string; className: string }) {
  return (
    <span
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={cn(
        className,
        "inline-flex items-center justify-center text-ink-3"
      )}
    >
      <ImageIcon aria-hidden className="size-4" />
    </span>
  )
}

/**
 * Ảnh sản phẩm trong khung cố định (DESIGN.md 2.12): chưa có ảnh, địa chỉ lạ hoặc ảnh lỗi → ảnh thay thế, bố cục
 * không đổi. `alt=""` khi tên đã nằm ngay bên cạnh.
 */
export function ProductThumb({
  url,
  alt = "",
  className,
}: {
  url: string | null | undefined
  alt?: string
  className?: string
}) {
  const src = resolveAssetUrl(url, env.apiBaseUrl)
  const box = cn(
    "size-10 shrink-0 rounded-sm border border-hairline bg-surface-2",
    className
  )
  return src ? (
    <ThumbImage key={src} src={src} alt={alt} className={box} />
  ) : (
    <ThumbFallback alt={alt} className={box} />
  )
}
