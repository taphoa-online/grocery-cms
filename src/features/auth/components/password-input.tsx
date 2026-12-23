import { useState, type ComponentProps } from "react"
import { EyeIcon, EyeOffIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { t } from "@/locales"

type PasswordInputProps = Omit<ComponentProps<"input">, "type"> & {
  /** Đổi giá trị (vd. tăng số sau mỗi lần gửi xong) → ô quay về che (DESIGN.md 2.11). */
  concealSignal?: unknown
}

/**
 * Ô mật khẩu có nút hiện/ẩn ở mép phải trong ô (DESIGN.md 2.11): nút icon ghost 24px + `hit-area-24`, nhãn
 * "Hiện/Ẩn mật khẩu", `aria-pressed`, `type="button"` để không gửi form. Mặc định che.
 */
export function PasswordInput({
  className,
  concealSignal,
  disabled,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false)
  const [signal, setSignal] = useState(concealSignal)
  // Điều chỉnh state ngay khi render khi tín hiệu đổi (không cần effect).
  if (signal !== concealSignal) {
    setSignal(concealSignal)
    setVisible(false)
  }

  const Icon = visible ? EyeOffIcon : EyeIcon
  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        disabled={disabled}
        className={cn("pr-10", className)}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="hit-area-24 absolute top-1/2 right-1.5 size-6 -translate-y-1/2 pointer-coarse:size-6"
        aria-label={
          visible ? t.auth.passwordToggle.hide : t.auth.passwordToggle.show
        }
        aria-pressed={visible}
        disabled={disabled}
        onClick={() => setVisible((v) => !v)}
      >
        <Icon aria-hidden className="text-ink-2" />
      </Button>
    </div>
  )
}
