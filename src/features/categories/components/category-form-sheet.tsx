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
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { isApiError } from "@/lib/api/api-error"
import { cn } from "@/lib/utils"
import { t } from "@/locales"

import { categoryKeys } from "../api/category-keys"
import {
  useCreateCategory,
  useFetchLatestCategory,
  useUpdateCategory,
} from "../api/use-category-mutations"
import { needsHideConfirmation, parentOptions } from "../lib/category-actions"
import { CATEGORY_ERROR_CODES, mapCategoryError } from "../lib/category-errors"
import {
  buildCreatePayload,
  buildUpdatePayload,
  diffFormValues,
  emptyFormValues,
  isFormDirty,
  normalizeDescription,
  normalizeName,
  toFormValues,
  utf16Length,
  validateCategoryForm,
} from "../lib/category-form"
import { DESCRIPTION_MAX, MAX_CHILDREN, NAME_MAX } from "../lib/limits"
import { findCategory } from "../lib/category-tree"
import { toApiErrorLike } from "../lib/to-api-error"
import { HideCategoryDialog } from "./hide-category-dialog"
import type {
  AdminCategory,
  CategoryErrorKey,
  CategoryFormField,
  CategoryFormValues,
  CategoryTree,
  FormFieldError,
  FormFieldErrors,
  FormMode,
} from "../lib/types"

type Banner = {
  tone: "danger" | "warning" | "info"
  messageKey: CategoryErrorKey
  traceId: string | null
}

/**
 * Trạng thái khung (contracts/ui-states.md mục 2): nhập → (xung đột → đang tải bản mới → nhập) | đã xoá.
 */
type Phase = "input" | "conflict" | "loadingLatest" | "gone"

/** Thứ tự ô trên form (DESIGN.md 2.6) — lỗi đầu tiên theo thứ tự này nhận focus. */
const FIELD_ORDER: CategoryFormField[] = ["name", "parentId", "description"]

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

const fieldList = (fields: CategoryFormField[]) =>
  fields
    .map((f) => t.categories.form.fieldLabels[f])
    .join(t.categories.form.listSeparator)

/**
 * Khung thêm / sửa danh mục (DESIGN.md 2.6): sheet 480px bên phải để cây vẫn thấy phía sau. Giá trị form
 * khởi tạo một lần khi mở — cây tải lại nền không đè dữ liệu đang nhập (research R5).
 */
export function CategoryFormSheet({
  mode,
  category,
  tree,
  onClose,
  onSaved,
}: {
  mode: FormMode
  /** Danh mục đang sửa, đọc từ cây lúc mở (chỉ chế độ sửa). */
  category?: AdminCategory
  tree: CategoryTree
  onClose: () => void
  onSaved: (id: number) => void
}) {
  const ids = useId()
  const queryClient = useQueryClient()
  const create = useCreateCategory()
  const update = useUpdateCategory()
  const fetchLatest = useFetchLatestCategory()
  const isEdit = mode.kind === "edit"

  const [initial, setInitial] = useState<CategoryFormValues>(() =>
    mode.kind === "edit" && category
      ? toFormValues(category)
      : emptyFormValues(mode.kind === "create" ? mode.presetParentId : null)
  )
  const [values, setValues] = useState<CategoryFormValues>(initial)
  const [version, setVersion] = useState(
    mode.kind === "edit" ? mode.version : 0
  )
  const [errors, setErrors] = useState<FormFieldErrors>({})
  const [banner, setBanner] = useState<Banner | null>(null)
  const [phase, setPhase] = useState<Phase>("input")
  const [changed, setChanged] = useState<CategoryFormField[] | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  /** Số con đang hiện khi hỏi xác nhận ẩn gốc; `null` = không hỏi. */
  const [hideAsk, setHideAsk] = useState<number | null>(null)
  const inFlight = useRef(false)
  const fieldRefs = useRef<Partial<Record<CategoryFormField, HTMLElement>>>({})

  const parentField = parentOptions(tree, mode)
  const nameCount = utf16Length(normalizeName(values.name))
  const descriptionCount = utf16Length(
    normalizeDescription(values.description) ?? ""
  )
  const isPending = create.isPending || update.isPending

  const set = <K extends keyof CategoryFormValues>(
    key: K,
    value: CategoryFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }))
    // Sửa ô thì bỏ lỗi cũ của ô đó (kể cả lỗi từ server); lỗi mới hiện khi rời ô hoặc khi lưu.
    setErrors((prev) =>
      prev[key as CategoryFormField] ? { ...prev, [key]: undefined } : prev
    )
  }

  const validateOnBlur = (field: "name" | "description") => {
    const found = validateCategoryForm(values)[field]
    if (found) setErrors((prev) => ({ ...prev, [field]: found }))
  }

  const focusFirst = (found: FormFieldErrors) => {
    const first = FIELD_ORDER.find((f) => found[f])
    if (first) fieldRefs.current[first]?.focus()
  }

  const requestClose = () => {
    if (phase !== "gone" && isFormDirty(initial, values))
      setConfirmDiscard(true)
    else onClose()
  }

  const handleError = (error: unknown, retry: () => void) => {
    const { decision, refetchTree } = mapCategoryError(
      toApiErrorLike(error),
      isEdit ? "update" : "create"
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
      case "conflict":
        setChanged(null)
        setPhase("conflict")
        return
      case "gone":
        setPhase("gone")
        return
      case "toast":
        notify.danger(t.categories.errors[decision.messageKey], {
          traceId: decision.traceId,
          action: decision.retry
            ? { label: t.common.retry, onClick: retry }
            : undefined,
        })
    }
  }

  const send = (snapshot: CategoryFormValues, sentVersion: number) => {
    // Chặn gửi lần hai trong lúc chờ (bấm đúp, Enter liên tiếp) trước khi nút kịp khoá.
    if (inFlight.current) return
    inFlight.current = true
    setBanner(null)
    const retry = () => send(snapshot, sentVersion)
    const settle = () => {
      inFlight.current = false
    }

    if (mode.kind === "edit") {
      update.mutate(
        { id: mode.id, body: buildUpdatePayload(snapshot, sentVersion) },
        {
          onSuccess: (saved) => {
            notify.success(t.categories.form.saved)
            onSaved(saved.id)
          },
          onError: (error) => handleError(error, retry),
          onSettled: settle,
        }
      )
    } else {
      create.mutate(buildCreatePayload(snapshot), {
        onSuccess: (created) => {
          notify.success(t.categories.added)
          onSaved(created.id)
        },
        onError: (error) => handleError(error, retry),
        onSettled: settle,
      })
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found = validateCategoryForm(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      focusFirst(found)
      return
    }
    // Tắt "Hiển thị với khách" của gốc còn con đang hiện → hỏi trước khi lưu (theo cây mới nhất).
    if (mode.kind === "edit") {
      const current = findCategory(tree, mode.id)?.category
      const ask = current && needsHideConfirmation(current, values.visible)
      if (ask && ask.confirm) {
        setHideAsk(ask.visibleChildCount)
        return
      }
    }
    send(values, version)
  }

  const loadLatest = async () => {
    if (mode.kind !== "edit") return
    setPhase("loadingLatest")
    try {
      const latest = await fetchLatest(mode.id)
      const next = toFormValues(latest)
      setChanged(diffFormValues(values, next))
      setValues(next)
      setInitial(next)
      setVersion(latest.version)
      setErrors({})
      setBanner(null)
      setPhase("input")
    } catch (error) {
      if (isApiError(error) && error.code === CATEGORY_ERROR_CODES.notFound) {
        void queryClient.invalidateQueries({ queryKey: categoryKeys.all })
        setPhase("gone")
        return
      }
      setPhase("conflict")
      notify.danger(t.categories.form.loadLatestFailed, {
        traceId: isApiError(error) ? error.traceId : null,
      })
    }
  }

  const nameId = `${ids}-name`
  const descriptionId = `${ids}-description`
  const parentId = `${ids}-parent`
  const visibleId = `${ids}-visible`
  const title = isEdit
    ? t.categories.form.titleEdit
    : mode.presetParentId === null
      ? t.categories.form.titleCreate
      : t.categories.form.titleCreateChild

  const gone = (
    <>
      <SheetBody>
        <InlineBanner tone="danger" title={t.categories.errors.notFound} />
      </SheetBody>
      <SheetFooter>
        <Button variant="secondary" onClick={onClose}>
          {t.common.close}
        </Button>
      </SheetFooter>
    </>
  )

  const form = (
    <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <SheetBody className="flex flex-col gap-5">
        {(phase === "conflict" || phase === "loadingLatest") && (
          <InlineBanner
            tone="info"
            title={t.categories.form.conflict}
            action={
              <Button
                variant="secondary"
                size="sm"
                disabled={phase === "loadingLatest"}
                onClick={() => void loadLatest()}
              >
                {phase === "loadingLatest"
                  ? t.categories.form.loadingLatest
                  : t.categories.form.loadLatest}
              </Button>
            }
          >
            {t.categories.form.conflictHint}
          </InlineBanner>
        )}
        {phase === "input" && changed && (
          <InlineBanner tone="info" title={t.categories.form.latestLoaded}>
            {changed.length > 0
              ? t.categories.form.changedFields(fieldList(changed))
              : t.categories.form.latestSame}
          </InlineBanner>
        )}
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
            onBlur={() => validateOnBlur("name")}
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
          <Label htmlFor={parentId}>{t.categories.form.parent}</Label>
          <NativeSelect
            id={parentId}
            ref={(el) => {
              if (el) fieldRefs.current.parentId = el
            }}
            value={values.parentId === null ? "" : String(values.parentId)}
            onChange={(e) =>
              set(
                "parentId",
                e.target.value === "" ? null : Number(e.target.value)
              )
            }
            disabled={parentField.locked}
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
          <FieldMessage id={`${parentId}-error`} error={errors.parentId} />
          <p id={`${parentId}-hint`} className="text-caption text-ink-2">
            {parentField.locked
              ? t.categories.form.parentLocked(parentField.childCount)
              : t.categories.form.parentHint}
          </p>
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
            onBlur={() => validateOnBlur("description")}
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

        {mode.kind === "edit" && (
          <>
            <div className="flex items-center gap-3">
              <Label htmlFor={visibleId} className="flex-1">
                {t.categories.form.visible}
              </Label>
              <Switch
                id={visibleId}
                checked={values.visible}
                onCheckedChange={(checked) => set("visible", checked)}
              />
              <span aria-hidden className="w-8 text-caption text-ink-2">
                {values.visible
                  ? t.categories.form.visibleOn
                  : t.categories.form.visibleOff}
              </span>
            </div>
            <p className="text-caption text-ink-2">
              {t.categories.form.slug(mode.slug)}
            </p>
          </>
        )}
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
          {isPending
            ? t.categories.form.saving
            : isEdit
              ? t.categories.form.saveEdit
              : t.categories.form.save}
        </Button>
      </SheetFooter>
    </form>
  )

  return (
    <>
      <Sheet open onOpenChange={(open) => !open && requestClose()}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription>
              {isEdit
                ? t.categories.form.descriptionEdit
                : t.categories.form.description}
            </SheetDescription>
          </SheetHeader>
          {phase === "gone" ? gone : form}
        </SheetContent>
      </Sheet>

      {hideAsk !== null && (
        <HideCategoryDialog
          name={normalizeName(values.name)}
          visibleChildCount={hideAsk}
          onCancel={() => setHideAsk(null)}
          onConfirm={() => {
            setHideAsk(null)
            send(values, version)
          }}
        />
      )}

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
