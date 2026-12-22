import { useId, useRef, useState, type FormEvent, type ReactNode } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Loader2Icon } from "lucide-react"

import { InlineBanner } from "@/components/patterns/inline-banner"
import { notify } from "@/components/patterns/notify"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { t } from "@/locales"

import { categoryKeys } from "../api/category-keys"
import { useCreateCategory } from "../api/use-category-mutations"
import { parentOptions } from "../lib/category-actions"
import { mapCategoryError } from "../lib/category-errors"
import {
  buildCreatePayload,
  emptyFormValues,
  isFormDirty,
  normalizeDescription,
  normalizeName,
  utf16Length,
  validateCategoryForm,
} from "../lib/category-form"
import { DESCRIPTION_MAX, MAX_CHILDREN, NAME_MAX } from "../lib/limits"
import { toApiErrorLike } from "../lib/to-api-error"
import type {
  CategoryErrorKey,
  CategoryFormField,
  CategoryFormValues,
  CategoryTree,
  CreateCategoryBody,
  FormFieldError,
  FormFieldErrors,
  FormMode,
} from "../lib/types"

type Banner = {
  tone: "danger" | "warning" | "info"
  messageKey: CategoryErrorKey
  traceId: string | null
}

/** Thứ tự ô trên form — lỗi đầu tiên theo thứ tự này nhận focus. */
const FIELD_ORDER: CategoryFormField[] = ["name", "description", "parentId"]

function fieldErrorText(error: FormFieldError): string {
  const texts = t.categories.form.fieldErrors
  switch (error.key) {
    case "tooLong":
      return texts.tooLong(
        typeof error.params?.max === "number" ? error.params.max : NAME_MAX
      )
    case "server":
      return error.serverMessage ?? texts.server
    default:
      return texts[error.key]
  }
}

function FieldMessage({ id, error }: { id: string; error?: FormFieldError }) {
  if (!error) return null
  return (
    <p id={id} className="text-caption text-danger-fg">
      {fieldErrorText(error)}
    </p>
  )
}

function Counter({
  id,
  count,
  max,
}: {
  id: string
  count: number
  max: number
}) {
  return (
    <span
      id={id}
      aria-label={t.categories.form.counterLabel(count, max)}
      className={cn(
        "ml-auto text-caption tabular-nums",
        count > max ? "text-danger-fg" : "text-ink-2"
      )}
    >
      {t.categories.form.counter(count, max)}
    </span>
  )
}

function FieldFooter({ children }: { children: ReactNode }) {
  return <div className="flex items-start gap-3">{children}</div>
}

const describedBy = (...ids: Array<string | false | undefined>) =>
  ids.filter(Boolean).join(" ") || undefined

/**
 * Khung thêm danh mục (DESIGN.md 2.6): sheet 480px bên phải để cây vẫn thấy phía sau. Giá trị form khởi tạo
 * một lần khi mở — cây tải lại nền không đè dữ liệu đang nhập.
 */
export function CategoryFormSheet({
  mode,
  tree,
  onClose,
  onSaved,
}: {
  mode: Extract<FormMode, { kind: "create" }>
  tree: CategoryTree
  onClose: () => void
  onSaved: (id: number) => void
}) {
  const ids = useId()
  const queryClient = useQueryClient()
  const create = useCreateCategory()

  const [initial] = useState(() => emptyFormValues(mode.presetParentId))
  const [values, setValues] = useState<CategoryFormValues>(initial)
  const [errors, setErrors] = useState<FormFieldErrors>({})
  const [banner, setBanner] = useState<Banner | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const inFlight = useRef(false)
  const fieldRefs = useRef<Partial<Record<CategoryFormField, HTMLElement>>>({})

  const parentField = parentOptions(tree, mode)
  const nameCount = utf16Length(normalizeName(values.name))
  const descriptionCount = utf16Length(
    normalizeDescription(values.description) ?? ""
  )
  const isPending = create.isPending

  const set = <K extends keyof CategoryFormValues>(
    key: K,
    value: CategoryFormValues[K]
  ) => setValues((prev) => ({ ...prev, [key]: value }))

  const focusFirst = (found: FormFieldErrors) => {
    const first = FIELD_ORDER.find((f) => found[f])
    if (first) fieldRefs.current[first]?.focus()
  }

  const requestClose = () => {
    if (isFormDirty(initial, values)) setConfirmDiscard(true)
    else onClose()
  }

  const handleError = (error: unknown, payload: CreateCategoryBody) => {
    const { decision, refetchTree } = mapCategoryError(
      toApiErrorLike(error),
      "create"
    )
    if (refetchTree)
      void queryClient.invalidateQueries({ queryKey: categoryKeys.all })

    switch (decision.kind) {
      case "field":
        setErrors(decision.errors)
        if (decision.unmatched.length > 0)
          setBanner({
            tone: "danger",
            messageKey: "validationFailed",
            traceId: null,
          })
        focusFirst(decision.errors)
        return
      case "banner":
        setBanner(decision)
        return
      case "toast":
        notify.danger(t.categories.errors[decision.messageKey], {
          traceId: decision.traceId,
          action: decision.retry
            ? { label: t.common.retry, onClick: () => send(payload) }
            : undefined,
        })
        return
      default:
        // conflict / gone không xảy ra khi thêm (contracts/ui-states.md mục 1).
        notify.danger(t.categories.errors.server, {
          traceId: decision.traceId,
        })
    }
  }

  const send = (payload: CreateCategoryBody) => {
    // Chặn gửi lần hai trong lúc chờ (bấm đúp, Enter liên tiếp) trước khi nút kịp khoá.
    if (inFlight.current) return
    inFlight.current = true
    setBanner(null)
    create.mutate(payload, {
      onSuccess: (created) => {
        notify.success(t.categories.added)
        onSaved(created.id)
      },
      onError: (error) => handleError(error, payload),
      onSettled: () => {
        inFlight.current = false
      },
    })
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found = validateCategoryForm(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      focusFirst(found)
      return
    }
    send(buildCreatePayload(values))
  }

  const nameId = `${ids}-name`
  const descriptionId = `${ids}-description`
  const parentId = `${ids}-parent`
  const title =
    mode.presetParentId === null
      ? t.categories.form.titleCreate
      : t.categories.form.titleCreateChild

  return (
    <>
      <Sheet open onOpenChange={(open) => !open && requestClose()}>
        <SheetContent>
          <form
            noValidate
            onSubmit={submit}
            className="flex min-h-0 flex-1 flex-col"
          >
            <SheetHeader>
              <SheetTitle>{title}</SheetTitle>
              <SheetDescription>
                {t.categories.form.description}
              </SheetDescription>
            </SheetHeader>

            <SheetBody className="flex flex-col gap-5">
              {banner && (
                <InlineBanner
                  tone={banner.tone}
                  title={t.categories.errors[banner.messageKey]}
                  traceId={banner.traceId}
                />
              )}

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={nameId}>{t.categories.form.name}</Label>
                <Input
                  id={nameId}
                  ref={(el) => {
                    if (el) fieldRefs.current.name = el
                  }}
                  value={values.name}
                  onChange={(e) => set("name", e.target.value)}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={describedBy(
                    errors.name && `${nameId}-error`,
                    `${nameId}-counter`
                  )}
                  autoComplete="off"
                  required
                />
                <FieldFooter>
                  <FieldMessage id={`${nameId}-error`} error={errors.name} />
                  <Counter
                    id={`${nameId}-counter`}
                    count={nameCount}
                    max={NAME_MAX}
                  />
                </FieldFooter>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={descriptionId}>
                  {t.categories.form.descriptionField}
                </Label>
                <Textarea
                  id={descriptionId}
                  ref={(el) => {
                    if (el) fieldRefs.current.description = el
                  }}
                  value={values.description}
                  onChange={(e) => set("description", e.target.value)}
                  aria-invalid={errors.description ? true : undefined}
                  aria-describedby={describedBy(
                    errors.description && `${descriptionId}-error`,
                    `${descriptionId}-hint`,
                    `${descriptionId}-counter`
                  )}
                />
                <FieldFooter>
                  <div className="flex flex-col gap-1">
                    <FieldMessage
                      id={`${descriptionId}-error`}
                      error={errors.description}
                    />
                    <p
                      id={`${descriptionId}-hint`}
                      className="text-caption text-ink-2"
                    >
                      {t.categories.form.descriptionHint}
                    </p>
                  </div>
                  <Counter
                    id={`${descriptionId}-counter`}
                    count={descriptionCount}
                    max={DESCRIPTION_MAX}
                  />
                </FieldFooter>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={parentId}>{t.categories.form.parent}</Label>
                <NativeSelect
                  id={parentId}
                  ref={(el) => {
                    if (el) fieldRefs.current.parentId = el
                  }}
                  value={
                    values.parentId === null ? "" : String(values.parentId)
                  }
                  onChange={(e) =>
                    set(
                      "parentId",
                      e.target.value === "" ? null : Number(e.target.value)
                    )
                  }
                  aria-invalid={errors.parentId ? true : undefined}
                  aria-describedby={describedBy(
                    errors.parentId && `${parentId}-error`,
                    `${parentId}-hint`
                  )}
                >
                  <option value="">{t.categories.form.parentNone}</option>
                  {!parentField.locked &&
                    parentField.options.map((option) => (
                      <option
                        key={option.id}
                        value={option.id}
                        disabled={!option.state.enabled}
                      >
                        {option.state.enabled
                          ? option.name
                          : t.categories.form.parentFullOption(
                              option.name,
                              MAX_CHILDREN
                            )}
                      </option>
                    ))}
                </NativeSelect>
                <FieldMessage
                  id={`${parentId}-error`}
                  error={errors.parentId}
                />
                <p id={`${parentId}-hint`} className="text-caption text-ink-2">
                  {t.categories.form.parentHint}
                </p>
              </div>
            </SheetBody>

            <SheetFooter>
              <Button variant="secondary" onClick={requestClose}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && (
                  <Loader2Icon
                    aria-hidden
                    className="animate-spin motion-reduce:animate-none"
                  />
                )}
                {isPending ? t.categories.form.saving : t.categories.form.save}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <AlertDialogContent>
          <AlertDialogTitle>{t.categories.form.discard.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {t.categories.form.discard.description}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t.categories.form.discard.keep}
            </AlertDialogCancel>
            <AlertDialogAction onClick={onClose}>
              {t.categories.form.discard.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
