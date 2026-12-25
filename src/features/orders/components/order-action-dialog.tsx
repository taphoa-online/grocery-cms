import { useEffect, useRef, useState, type FormEvent } from "react"
import { Loader2Icon } from "lucide-react"

import { MAIN_CONTENT_ID } from "@/components/layout/app-shell"
import { Field } from "@/components/patterns/field"
import {
  InlineBanner,
  type BannerTone,
} from "@/components/patterns/inline-banner"
import { notify } from "@/components/patterns/notify"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { toApiErrorLike } from "@/lib/api/to-api-error"
import { normalizeText, utf16Length } from "@/lib/text"
import { t } from "@/locales"

import { useOrderAction, useRereadOrder } from "../api/use-order-action"
import {
  ACTION_FIELD_MAX,
  actionDialogView,
  actionFieldErrorText,
  actionOutcome,
  buildActionRequest,
  validateActionInput,
} from "../lib/order-actions"
import { orderStatusView } from "../lib/order-display"
import { mapOrderError } from "../lib/order-errors"
import type {
  ActionFieldError,
  AdminOrder,
  OrderAction,
  OrderErrorDecision,
} from "../lib/types"

type Notice = { tone: BannerTone; text: string; traceId: string | null }
/** `unknown`: đã gửi mà không đọc lại được đơn, khoá gửi cho tới khi biết kết quả. */
type Phase = "input" | "reading" | "unknown"

/**
 * Hộp xác nhận một thao tác trên đơn (DESIGN.md 2.13). Giữ riêng bản đơn lúc mở: đơn tải lại ngầm phía sau không được âm
 * thầm đổi `version` của thứ người dùng đang đọc. Không bao giờ tự gửi lại; 409 hoặc mất phản hồi thì đọc lại đơn trước.
 */
export function OrderActionDialog({
  action,
  order: initialOrder,
  onClose,
  onGone,
}: {
  action: OrderAction
  order: AdminOrder
  onClose: () => void
  onGone: () => void
}) {
  const texts = t.orders.dialog
  const act = useOrderAction()
  const reread = useRereadOrder()
  const [order, setOrder] = useState(initialOrder)
  const [text, setText] = useState("")
  const [error, setError] = useState<ActionFieldError | undefined>()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [phase, setPhase] = useState<Phase>("input")
  const inputRef = useRef<HTMLElement | null>(null)
  /** Đơn đã đổi: nút mở hộp có thể không còn để trả focus về. */
  const changed = useRef(false)
  /** Tăng để đặt lại focus vào ô sau khi ô mở khoá. */
  const [focusCount, setFocusCount] = useState(0)

  const view = actionDialogView(action, order)
  const { field } = view
  const isBusy = act.isPending || phase === "reading"
  useEffect(() => {
    if (focusCount > 0 && !isBusy) inputRef.current?.focus()
  }, [focusCount, isBusy])

  const finish = () => {
    changed.current = true
    onClose()
  }

  const check = async (
    why: Extract<OrderErrorDecision, { kind: "reread" }>["why"],
    traceId: string | null
  ) => {
    setPhase("reading")
    setNotice(null)
    let latest: AdminOrder
    try {
      latest = await reread(order.id)
    } catch (rereadError) {
      const failure = mapOrderError(toApiErrorLike(rereadError), "load")
      if (failure.kind === "none") return
      if (failure.kind === "gone") {
        onGone()
        return
      }
      setNotice({ tone: "danger", text: texts.unknownResult, traceId })
      setPhase("unknown")
      return
    }
    const outcome = actionOutcome(action, latest)
    if (outcome === "done") {
      notify.success(t.orders.actions[action].done)
      finish()
    } else if (outcome === "changed") {
      notify.info(texts.changedTo(orderStatusView(latest.status).label))
      finish()
    } else {
      setOrder(latest)
      setNotice(
        why === "conflict"
          ? { tone: "info", text: texts.conflict, traceId: null }
          : { tone: "danger", text: texts.notDone, traceId }
      )
      setPhase("input")
      setFocusCount((n) => n + 1)
    }
  }

  const send = () => {
    if (isBusy || phase !== "input") return
    const found = validateActionInput(action, text)
    setError(found)
    if (found) {
      inputRef.current?.focus()
      return
    }
    setNotice(null)
    act
      .mutateAsync({
        id: order.id,
        request: buildActionRequest(action, text, order.version),
      })
      .then(
        () => {
          notify.success(t.orders.actions[action].done)
          finish()
        },
        (sendError: unknown) => {
          const decision = mapOrderError(
            toApiErrorLike(sendError),
            "action",
            field
          )
          if (decision.kind === "gone") onGone()
          else if (decision.kind === "reread")
            void check(decision.why, decision.traceId)
          else if (decision.kind === "field") {
            setError(decision.error)
            setFocusCount((n) => n + 1)
          } else if (decision.kind === "message")
            setNotice({
              tone: "danger",
              text: t.orders.errors[decision.messageKey],
              traceId: decision.traceId,
            })
        }
      )
  }

  const inputProps = {
    disabled: isBusy,
    value: text,
    onChange: (event: { target: { value: string } }) => {
      setText(event.target.value)
      setError(undefined)
    },
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        // Đang gửi hoặc đang đọc lại thì không đóng: kết quả còn phải báo trong hộp.
        if (!open && !isBusy) onClose()
      }}
    >
      <DialogContent
        onCloseAutoFocus={(event) => {
          if (!changed.current) return
          event.preventDefault()
          document.getElementById(MAIN_CONTENT_ID)?.focus()
        }}
      >
        <DialogTitle className="wrap-break-word">{view.title}</DialogTitle>
        <DialogDescription asChild>
          <div className="flex flex-col gap-1 wrap-break-word">
            {view.lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </DialogDescription>
        <form
          noValidate
          className="mt-4"
          onSubmit={(event: FormEvent) => {
            event.preventDefault()
            send()
          }}
        >
          {notice && (
            <InlineBanner
              className="mb-4"
              tone={notice.tone}
              title={notice.text}
              traceId={notice.traceId}
              action={
                phase === "unknown" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void check("uncertain", notice.traceId)}
                  >
                    {texts.checkAgain}
                  </Button>
                )
              }
            />
          )}
          {field && (
            <Field
              label={texts.fields[field]}
              required={view.required}
              hint={texts.hints[field]}
              error={actionFieldErrorText(field, error)}
              counter={{
                count: utf16Length(normalizeText(text)),
                max: ACTION_FIELD_MAX[field],
              }}
            >
              {(props) =>
                field === "reason" ? (
                  <Textarea
                    {...props}
                    {...inputProps}
                    ref={(el) => {
                      inputRef.current = el
                    }}
                  />
                ) : (
                  <Input
                    {...props}
                    {...inputProps}
                    autoComplete="off"
                    ref={(el) => {
                      inputRef.current = el
                    }}
                  />
                )
              }
            </Field>
          )}
          <DialogFooter>
            <Button variant="secondary" disabled={isBusy} onClick={onClose}>
              {t.common.close}
            </Button>
            <Button
              type="submit"
              variant={action === "CANCEL" ? "destructive" : "primary"}
              disabled={isBusy || phase === "unknown"}
            >
              {isBusy && (
                <Loader2Icon
                  aria-hidden
                  className="animate-spin motion-reduce:animate-none"
                />
              )}
              {phase === "reading"
                ? texts.checking
                : isBusy
                  ? texts.sending
                  : t.orders.actions[action].button}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
