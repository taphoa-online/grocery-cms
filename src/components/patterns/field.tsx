import { useId, type ReactNode } from "react"

import { CharCounter, FieldFooter } from "@/components/patterns/char-counter"
import { describedBy, FieldMessage } from "@/components/patterns/field-message"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

type ControlProps = {
  id: string
  required: boolean | undefined
  "aria-invalid": true | undefined
  "aria-describedby": string | undefined
}

/** Nhãn, ô nhập, câu lỗi, gợi ý và bộ đếm của một ô. */
export function Field({
  label,
  required,
  error,
  hint,
  counter,
  className,
  children,
}: {
  label: string
  required?: boolean
  error?: string
  hint?: string
  counter?: { count: number; max: number }
  className?: string
  children: (props: ControlProps) => ReactNode
}) {
  const id = useId()
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label htmlFor={id} className="gap-1">
        {label}
        {required && (
          <span aria-hidden className="text-danger-fg">
            *
          </span>
        )}
      </Label>
      {children({
        id,
        required,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy(
          error && `${id}-error`,
          hint && `${id}-hint`,
          counter && `${id}-counter`
        ),
      })}
      {(error || hint || counter) && (
        <FieldFooter>
          <div className="flex min-w-0 flex-col gap-1">
            <FieldMessage id={`${id}-error`} text={error} />
            {hint && (
              <p id={`${id}-hint`} className="text-caption text-ink-2">
                {hint}
              </p>
            )}
          </div>
          {counter && <CharCounter id={`${id}-counter`} {...counter} />}
        </FieldFooter>
      )}
    </div>
  )
}
