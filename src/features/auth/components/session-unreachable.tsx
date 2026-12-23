import { InlineBanner } from "@/components/patterns/inline-banner"
import { Button } from "@/components/ui/button"
import { t } from "@/locales"

/**
 * Không kết nối được lúc mở CMS (DESIGN.md 2.11): chưa biết phiên còn hay không nên không đưa về trang đăng
 * nhập; "Thử lại" gọi lại khôi phục.
 */
export function SessionUnreachable({
  traceId,
  onRetry,
}: {
  traceId: string | null
  onRetry: () => void
}) {
  return (
    <main className="min-h-svh bg-surface-2 pt-[15vh] min-[480px]:px-4">
      <title>{`${t.auth.unreachable.title} · ${t.app.name}`}</title>
      <div className="mx-auto w-full max-w-[400px] border-y border-hairline bg-canvas p-8 min-[480px]:rounded-lg min-[480px]:border-x">
        <InlineBanner
          tone="danger"
          title={t.auth.unreachable.title}
          traceId={traceId}
          action={
            <Button variant="secondary" size="sm" onClick={onRetry}>
              {t.common.retry}
            </Button>
          }
        >
          {t.auth.unreachable.description}
        </InlineBanner>
      </div>
    </main>
  )
}
