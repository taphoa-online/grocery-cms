import { useEffect, useRef, useState, type FormEvent } from "react"
import { Loader2Icon } from "lucide-react"

import { describedBy, FieldMessage } from "@/components/patterns/field-message"
import { PageHeader } from "@/components/layout/page-header"
import { InlineBanner } from "@/components/patterns/inline-banner"
import { notify } from "@/components/patterns/notify"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { t } from "@/locales"

import { useChangePassword } from "../api/use-change-password"
import { LockBanner } from "../components/lock-banner"
import { PasswordInput } from "../components/password-input"
import { mapPasswordError, toAuthErrorLike } from "../lib/auth-errors"
import { fieldErrorTexts, passwordFieldErrorText } from "../lib/field-messages"
import {
  PASSWORD_FIELDS,
  validatePasswordForm,
  type PasswordField,
  type PasswordValues,
} from "../lib/password-form"
import { useLockActive } from "../session/use-lock-active"

const EMPTY: PasswordValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
}

const LABELS: Record<PasswordField, string> = {
  currentPassword: t.auth.changePassword.currentPassword,
  newPassword: t.auth.changePassword.newPassword,
  confirmPassword: t.auth.changePassword.confirmPassword,
}

const AUTOCOMPLETE: Record<PasswordField, string> = {
  currentPassword: "current-password",
  newPassword: "new-password",
  confirmPassword: "new-password",
}

const isField = (field: string | null): field is PasswordField =>
  (PASSWORD_FIELDS as readonly string[]).includes(field ?? "")

type Banner = { message: string; traceId: string | null }
type Lock = { until: number | null; traceId: string | null }

/** Trang đổi mật khẩu (DESIGN.md 2.11, contracts/ui-states.md "Trang đổi mật khẩu"). */
export function ChangePasswordPage() {
  const change = useChangePassword()
  const [values, setValues] = useState<PasswordValues>(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<PasswordField, string>>>(
    {}
  )
  const [banner, setBanner] = useState<Banner | null>(null)
  const [lock, setLock] = useState<Lock | null>(null)
  const [concealSignal, setConcealSignal] = useState(0)
  const refs = useRef<Partial<Record<PasswordField, HTMLInputElement | null>>>(
    {}
  )
  // Focus sau khi render: lúc báo lỗi, các ô có thể vẫn đang khoá (đang gửi).
  const focusRequest = useRef<PasswordField | null>(null)
  const [focusTick, setFocusTick] = useState(0)

  const lockActive = useLockActive(lock?.until ?? null)
  const submitLocked = lock !== null && lock.until !== null && lockActive
  const showLock = lock !== null && (lock.until === null || lockActive)

  useEffect(() => {
    if (change.isPending || !focusRequest.current) return
    refs.current[focusRequest.current]?.focus()
    focusRequest.current = null
  }, [focusTick, change.isPending])

  const requestFocus = (field: string | null) => {
    if (!isField(field)) return
    focusRequest.current = field
    setFocusTick((n) => n + 1)
  }

  const set = (field: PasswordField, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const clearFields = (fields: string[]) => {
    if (fields.length === 0) return
    setValues((prev) => {
      const next = { ...prev }
      for (const field of fields) if (isField(field)) next[field] = ""
      return next
    })
  }

  const handleError = (error: unknown) => {
    const decision = mapPasswordError(toAuthErrorLike(error), Date.now())
    switch (decision.kind) {
      case "none":
        return
      case "fields":
        setErrors(decision.fields)
        clearFields(decision.clear)
        requestFocus(decision.focus)
        return
      case "locked":
        setLock({ until: decision.until, traceId: decision.traceId })
        clearFields(decision.clear)
        return
      case "banner":
        setBanner({ message: decision.message, traceId: decision.traceId })
        clearFields(decision.clear)
        requestFocus(decision.focus)
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (change.isPending || submitLocked) return
    const found = validatePasswordForm(values)
    if (Object.keys(found).length > 0) {
      setErrors(fieldErrorTexts(found, passwordFieldErrorText))
      requestFocus(PASSWORD_FIELDS.find((field) => found[field]) ?? null)
      return
    }
    setErrors({})
    setBanner(null)
    setLock(null)
    change.mutate(values, {
      onSuccess: () => {
        setValues(EMPTY)
        notify.success(t.auth.changePassword.success)
      },
      onError: handleError,
      onSettled: () => setConcealSignal((n) => n + 1),
    })
  }

  return (
    <>
      <PageHeader
        title={t.auth.changePassword.title}
        description={t.auth.changePassword.description}
      />
      <form
        noValidate
        onSubmit={submit}
        className="flex max-w-[400px] flex-col gap-4"
      >
        {showLock && lock && (
          <LockBanner
            form="password"
            until={lock.until}
            traceId={lock.traceId}
          />
        )}
        {banner && (
          <InlineBanner
            tone="danger"
            title={banner.message}
            traceId={banner.traceId}
          />
        )}

        <fieldset disabled={change.isPending} className="flex flex-col gap-4">
          {PASSWORD_FIELDS.map((field) => {
            const id = `change-password-${field}`
            const hintId = field === "newPassword" ? `${id}-hint` : undefined
            return (
              <div key={field} className="flex flex-col gap-1.5">
                <Label htmlFor={id}>{LABELS[field]}</Label>
                <PasswordInput
                  id={id}
                  ref={(el) => {
                    refs.current[field] = el
                  }}
                  autoComplete={AUTOCOMPLETE[field]}
                  value={values[field]}
                  onChange={(e) => set(field, e.target.value)}
                  concealSignal={concealSignal}
                  aria-invalid={errors[field] ? true : undefined}
                  aria-describedby={describedBy(
                    errors[field] && `${id}-error`,
                    hintId
                  )}
                />
                <FieldMessage id={`${id}-error`} text={errors[field]} />
                {hintId && (
                  <p id={hintId} className="text-caption text-ink-2">
                    {t.auth.changePassword.newPasswordHint}
                  </p>
                )}
              </div>
            )
          })}
        </fieldset>

        <div>
          <Button type="submit" disabled={change.isPending || submitLocked}>
            {change.isPending && (
              <Loader2Icon
                aria-hidden
                className="animate-spin motion-reduce:animate-none"
              />
            )}
            {change.isPending
              ? t.auth.changePassword.submitting
              : t.auth.changePassword.submit}
          </Button>
        </div>
      </form>
    </>
  )
}
