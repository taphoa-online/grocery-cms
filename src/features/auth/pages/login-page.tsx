import { useEffect, useRef, useState, type FormEvent } from "react"
import { Loader2Icon } from "lucide-react"
import { Navigate, useLocation, useSearchParams } from "react-router"

import { describedBy, FieldMessage } from "@/components/patterns/field-message"
import { paths } from "@/app/paths"
import { InlineBanner } from "@/components/patterns/inline-banner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { t } from "@/locales"

import { useLogin } from "../api/use-login"
import { LockBanner } from "../components/lock-banner"
import { PasswordInput } from "../components/password-input"
import { mapLoginError, toAuthErrorLike } from "../lib/auth-errors"
import { loginNotice } from "../lib/auth-state"
import { fieldErrorTexts, loginFieldErrorText } from "../lib/field-messages"
import {
  normalizeEmail,
  validateLoginForm,
  type LoginField,
  type LoginValues,
} from "../lib/login-form"
import { sanitizeReturnTo } from "../lib/return-to"
import { useLockActive } from "../session/use-lock-active"
import { useAuth } from "../session/use-auth"

const FIELD_ORDER: LoginField[] = ["email", "password"]
const EMPTY: LoginValues = { email: "", password: "" }

type Banner = { tone: "danger"; message: string; traceId: string | null }
type Lock = { email: string; until: number | null; traceId: string | null }

/**
 * Trang đăng nhập (DESIGN.md 2.11, contracts/ui-states.md "Trang đăng nhập"). Đăng nhập xong không tự
 * `navigate`: store chuyển sang `signed-in` và trang render `<Navigate>` tới đường dẫn quay về.
 */
export function LoginPage() {
  const auth = useAuth()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const login = useLogin()

  const [values, setValues] = useState<LoginValues>(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<LoginField, string>>>({})
  const [banner, setBanner] = useState<Banner | null>(null)
  const [lock, setLock] = useState<Lock | null>(null)
  const [showNotice, setShowNotice] = useState(true)
  const [concealSignal, setConcealSignal] = useState(0)
  const refs = useRef<Partial<Record<LoginField, HTMLInputElement | null>>>({})
  // Focus sau khi render: lúc báo lỗi, các ô có thể vẫn đang khoá (đang gửi) nên chưa nhận focus được.
  const focusRequest = useRef<LoginField | null>(null)
  const [focusTick, setFocusTick] = useState(0)

  const lockTimeActive = useLockActive(lock?.until ?? null)
  const sameEmail =
    lock !== null &&
    normalizeEmail(values.email).toLowerCase() === lock.email.toLowerCase()
  // Khoá tính theo email: sửa sang email khác thì nút mở lại và banner ẩn đi.
  // Khoá nút chỉ khi có giờ mở khoá và đúng email bị khoá (US4 kịch bản 3, 4).
  const submitLocked = sameEmail && lock?.until !== null && lockTimeActive
  const showLock = sameEmail && (lock?.until === null || lockTimeActive)

  useEffect(() => {
    refs.current.email?.focus()
  }, [])

  useEffect(() => {
    if (login.isPending || !focusRequest.current) return
    refs.current[focusRequest.current]?.focus()
    focusRequest.current = null
  }, [focusTick, login.isPending])

  if (auth.status === "signed-in") {
    const to = sanitizeReturnTo(searchParams.get("returnTo"), {
      loginPath: paths.login,
      fallback: paths.dashboard,
    })
    return <Navigate replace to={to} />
  }

  const notice = showNotice ? loginNotice(location.state) : null
  const ids = { email: "login-email", password: "login-password" }

  const set = (field: LoginField, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const requestFocus = (field: string | null) => {
    if (field !== "email" && field !== "password") return
    focusRequest.current = field
    setFocusTick((n) => n + 1)
  }

  const clearFields = (fields: string[]) => {
    if (fields.length === 0) return
    setValues((prev) => {
      const next = { ...prev }
      for (const field of fields)
        if (field === "email" || field === "password") next[field] = ""
      return next
    })
  }

  const handleError = (error: unknown) => {
    const decision = mapLoginError(toAuthErrorLike(error), Date.now())
    switch (decision.kind) {
      case "none":
        return
      case "fields":
        setErrors(decision.fields)
        clearFields(decision.clear)
        requestFocus(decision.focus)
        return
      case "locked":
        setLock({
          email: normalizeEmail(values.email),
          until: decision.until,
          traceId: decision.traceId,
        })
        clearFields(decision.clear)
        return
      case "banner":
        setBanner({
          tone: "danger",
          message: decision.message,
          traceId: decision.traceId,
        })
        clearFields(decision.clear)
        requestFocus(decision.focus)
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (login.isPending || submitLocked) return
    setShowNotice(false)
    const found = validateLoginForm(values)
    if (Object.keys(found).length > 0) {
      setErrors(fieldErrorTexts(found, loginFieldErrorText))
      requestFocus(FIELD_ORDER.find((field) => found[field]) ?? null)
      return
    }
    setErrors({})
    setBanner(null)
    setLock(null)
    login.mutate(values, {
      onError: handleError,
      onSettled: () => setConcealSignal((n) => n + 1),
    })
  }

  return (
    <main className="min-h-svh bg-surface-2 pt-[15vh] min-[480px]:px-4">
      <title>{`${t.auth.login.title} · ${t.app.name}`}</title>
      <div className="mx-auto w-full max-w-[400px] border-y border-hairline bg-canvas p-8 min-[480px]:rounded-lg min-[480px]:border-x">
        <p className="text-caption text-ink-2">{t.app.name}</p>
        <h1 className="text-page-title text-ink">{t.auth.login.title}</h1>

        <form noValidate onSubmit={submit} className="mt-6 flex flex-col gap-4">
          {notice === "session-expired" && (
            <InlineBanner tone="info" title={t.auth.notices.sessionExpired} />
          )}
          {notice === "logged-out" && (
            <InlineBanner tone="success" title={t.auth.notices.loggedOut} />
          )}
          {showLock && lock && (
            <LockBanner
              form="login"
              until={lock.until}
              traceId={lock.traceId}
            />
          )}
          {banner && (
            <InlineBanner
              tone={banner.tone}
              title={banner.message}
              traceId={banner.traceId}
            />
          )}

          <fieldset disabled={login.isPending} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={ids.email}>{t.auth.login.email}</Label>
              <Input
                id={ids.email}
                ref={(el) => {
                  refs.current.email = el
                }}
                type="email"
                autoComplete="username"
                value={values.email}
                onChange={(e) => set("email", e.target.value)}
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={describedBy(
                  errors.email && `${ids.email}-error`
                )}
              />
              <FieldMessage id={`${ids.email}-error`} text={errors.email} />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={ids.password}>{t.auth.login.password}</Label>
              <PasswordInput
                id={ids.password}
                ref={(el) => {
                  refs.current.password = el
                }}
                autoComplete="current-password"
                value={values.password}
                onChange={(e) => set("password", e.target.value)}
                concealSignal={concealSignal}
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={describedBy(
                  errors.password && `${ids.password}-error`
                )}
              />
              <FieldMessage
                id={`${ids.password}-error`}
                text={errors.password}
              />
            </div>
          </fieldset>

          <Button
            type="submit"
            className="mt-2 w-full"
            disabled={login.isPending || submitLocked}
          >
            {login.isPending && (
              <Loader2Icon
                aria-hidden
                className="animate-spin motion-reduce:animate-none"
              />
            )}
            {login.isPending ? t.auth.login.submitting : t.auth.login.submit}
          </Button>
        </form>
      </div>
    </main>
  )
}
