import { InlineBanner } from "@/components/patterns/inline-banner"

import { lockMessage } from "../lib/field-messages"

/** Banner warning tạm khoá (DESIGN.md 2.11): giờ thử lại cố định theo giờ Việt Nam, không đếm ngược. */
export function LockBanner({
  form,
  until,
  traceId,
}: {
  form: "login" | "password"
  until: number | null
  traceId: string | null
}) {
  return (
    <InlineBanner
      tone="warning"
      title={lockMessage(form, until)}
      traceId={traceId}
    />
  )
}
