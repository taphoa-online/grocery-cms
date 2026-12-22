import { RotateCw } from "lucide-react"
import { useRouteError } from "react-router"

import { Button } from "@/components/ui/button"
import { isApiError } from "@/lib/api/api-error"
import { t } from "@/locales"

/**
 * Hiện khi một trang ném lỗi khi render/tải (ErrorBoundary của router). Không hiện stack trace hay
 * câu lỗi kỹ thuật; chỉ hiện mã tra cứu nếu lỗi đến từ API để người dùng gửi khi báo lỗi.
 */
export function ErrorPage() {
  const error = useRouteError()
  const traceId = isApiError(error) ? error.traceId : null

  return (
    <section
      role="alert"
      className="max-w-xl rounded-lg border border-hairline bg-danger-bg px-6 py-6"
    >
      <title>{`${t.errorPage.title} · ${t.app.name}`}</title>
      <h1 className="text-section-title text-danger-fg">{t.errorPage.title}</h1>
      <p className="mt-2 text-body text-ink">{t.errorPage.description}</p>
      {traceId && (
        <p className="mt-2 text-caption text-ink-2">
          {t.errorPage.traceId(traceId)}
        </p>
      )}
      <Button
        variant="secondary"
        className="mt-4"
        onClick={() => window.location.reload()}
      >
        <RotateCw aria-hidden />
        {t.errorPage.reload}
      </Button>
    </section>
  )
}
