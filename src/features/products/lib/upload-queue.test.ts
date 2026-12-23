import { describe, expect, it } from "vitest"

import type { ApiErrorLike } from "@/lib/api/to-api-error"

import type { UploadItem } from "./types"
import {
  isQueueBusy,
  nextUpload,
  reconcileUncertain,
  uploadFailure,
  uploadQueueReducer,
  type UploadEvent,
  type UploadFailure,
} from "./upload-queue"

const item = (
  key: string,
  status: UploadItem["status"],
  rest: Partial<UploadItem> = {}
): UploadItem => ({
  key,
  fileName: `${key}.jpg`,
  status,
  progress: null,
  reason: null,
  traceId: null,
  canRetry: false,
  ...rest,
})
const err = (code: string, status = 400): ApiErrorLike => ({
  status,
  code,
  fieldErrors: [],
  traceId: null,
})
const statuses = (items: readonly UploadItem[]) =>
  Object.fromEntries(items.map((i) => [i.key, i.status]))
/** Đóng băng để chắc reducer không sửa đầu vào. */
const run = (items: UploadItem[], event: UploadEvent) => {
  items.forEach(Object.freeze)
  return uploadQueueReducer(Object.freeze(items), event)
}
const UNCERTAIN = { kind: "uncertain", reason: "connection" } as const
const failed = (
  p: Partial<Extract<UploadFailure, { kind: "failed" }>> = {}
) => ({
  kind: "failed" as const,
  reason: "invalidImage" as const,
  stop: false,
  canRetry: false,
  refetch: false,
  ...p,
})

describe("uploadFailure", () => {
  it.each<[ApiErrorLike, UploadFailure]>([
    [err("SESSION_ENDED"), { kind: "ignored" }],
    [err("PRODUCT_NOT_FOUND", 404), { kind: "gone" }],
    [err("PRODUCT_IMAGE_INVALID"), failed()],
    [err("VALIDATION_FAILED"), failed()],
    [err("PAYLOAD_TOO_LARGE", 413), failed({ reason: "tooLarge" })],
    [err("UNEXPECTED_RESPONSE", 413), failed({ reason: "tooLarge" })],
    [
      err("PRODUCT_IMAGE_LIMIT_REACHED", 422),
      failed({ reason: "limitReached", stop: true, refetch: true }),
    ],
    [
      err("PRODUCT_IMAGE_STORE_UNAVAILABLE", 503),
      failed({ reason: "storeUnavailable", stop: true, canRetry: true }),
    ],
    [err("AUTH_FORBIDDEN", 403), failed({ reason: "forbidden", stop: true })],
    [err("NETWORK_ERROR", 0), UNCERTAIN],
    [err("TIMEOUT", 0), UNCERTAIN],
    [err("INTERNAL_ERROR", 500), { kind: "uncertain", reason: "server" }],
    [err("UNEXPECTED_RESPONSE", 502), { kind: "uncertain", reason: "server" }],
    [err("UNKNOWN", 0), { kind: "uncertain", reason: "server" }],
  ])("%j", (error, expected) => {
    expect(uploadFailure(error)).toEqual(expected)
  })
})

describe("uploadQueueReducer", () => {
  it("add: nhận / loại đúng thứ tự; bỏ tệp đã xong của lượt trước, giữ tệp cần xử lý", () => {
    const next = run(
      [item("old", "saved"), item("bad", "rejected"), item("wait", "check")],
      {
        type: "add",
        files: [
          { key: "a", fileName: "a.jpg", rejected: null },
          { key: "b", fileName: "b.heic", rejected: "wrongType" },
        ],
      }
    )
    expect(statuses(next)).toEqual({
      wait: "check",
      a: "queued",
      b: "rejected",
    })
    expect(next[2].reason).toBe("wrongType")
  })

  it("queued → uploading → tiến độ → saved", () => {
    let items = run([item("a", "queued")], { type: "start", key: "a" })
    expect(statuses(items)).toEqual({ a: "uploading" })
    items = run([...items], { type: "progress", key: "a", progress: 0.4 })
    expect(items[0].progress).toBe(0.4)
    items = run([...items], { type: "saved", key: "a" })
    expect(items[0]).toMatchObject({ status: "saved", progress: 1 })
  })

  const three = () => [
    item("a", "saved"),
    item("b", "uploading"),
    item("c", "queued"),
  ]

  it("lỗi của riêng tệp → tệp sau vẫn chờ chạy", () => {
    const next = run(three(), {
      type: "failed",
      key: "b",
      failure: failed(),
      traceId: "t",
    })
    expect(statuses(next)).toEqual({ a: "saved", b: "failed", c: "queued" })
    expect(next[1]).toMatchObject({
      reason: "invalidImage",
      traceId: "t",
      canRetry: false,
    })
  })

  it.each([
    [failed({ stop: true, canRetry: true }), "failed", true],
    [UNCERTAIN, "uncertain", false],
  ] as const)("lỗi chung %j → dừng tệp sau", (failure, status, canRetry) => {
    const next = run(three(), {
      type: "failed",
      key: "b",
      failure,
      traceId: null,
    })
    expect(statuses(next)).toEqual({ a: "saved", b: status, c: "stopped" })
    expect(next[1].canRetry).toBe(canRetry)
    expect(next[2]).toMatchObject({ reason: "stopped", canRetry: true })
  })

  it("uncertain → failed / check, đều thử lại được", () => {
    const start = [
      item("a", "uncertain", { reason: "connection", traceId: "t" }),
    ]
    expect(
      run(start, { type: "reconciled", key: "a", result: "failed" })[0]
    ).toMatchObject({
      status: "failed",
      reason: "connection",
      traceId: "t",
      canRetry: true,
    })
    expect(
      run(start, { type: "reconciled", key: "a", result: "check" })[0]
    ).toMatchObject({ status: "check", reason: "maybeSaved", canRetry: true })
  })

  it.each(["failed", "check", "stopped"] as const)(
    "%s → thử lại → queued, xoá lỗi cũ",
    (status) => {
      const start = [
        item("a", status, { canRetry: true, reason: "server", traceId: "t" }),
      ]
      expect(run(start, { type: "retry", key: "a" })[0]).toEqual(
        item("a", "queued")
      )
    }
  )

  it("tệp không cho thử lại → giữ nguyên", () => {
    const start = [item("a", "failed", { reason: "invalidImage" })]
    expect(run(start, { type: "retry", key: "a" })).toEqual(start)
  })

  it("dismiss: bỏ tệp không chạy, không bỏ tệp đang chạy", () => {
    const items = [item("a", "rejected"), item("b", "uploading")]
    expect(statuses(run(items, { type: "dismiss", key: "a" }))).toEqual({
      b: "uploading",
    })
    expect(run(items, { type: "dismiss", key: "b" })).toBe(items)
  })

  it("stop-all: dừng tệp đang tải và đang chờ", () => {
    expect(statuses(run(three(), { type: "stop-all" }))).toEqual({
      a: "saved",
      b: "stopped",
      c: "stopped",
    })
  })

  it.each<UploadEvent>([
    { type: "add", files: [] },
    { type: "start", key: "b" },
    { type: "saved", key: "c" },
    { type: "saved", key: "khong-co" },
    { type: "progress", key: "a", progress: 0.5 },
    { type: "failed", key: "a", failure: UNCERTAIN, traceId: null },
    { type: "reconciled", key: "b", result: "check" },
    { type: "retry", key: "b" },
    { type: "dismiss", key: "khong-co" },
  ])("sự kiện không hợp trạng thái %j → giữ nguyên state", (event) => {
    const items = three()
    expect(run(items, event)).toBe(items)
  })
})

describe("nextUpload / isQueueBusy", () => {
  it.each([
    [[], null, false],
    [[item("a", "queued"), item("b", "queued")], "a", true],
    [[item("a", "uploading"), item("b", "queued")], null, true],
    [[item("a", "uncertain"), item("b", "stopped")], null, false],
    [[item("a", "saved"), item("b", "rejected")], null, false],
  ])("%#", (items, key, busy) => {
    expect(nextUpload(items)?.key ?? null).toBe(key)
    expect(isQueueBusy(items)).toBe(busy)
  })
})

describe("reconcileUncertain", () => {
  const known = new Set([1, 2])
  it.each([
    [[{ id: 1 }, { id: 2 }], "failed"],
    [[{ id: 1 }], "failed"], // người khác vừa gỡ bớt
    [[], "failed"],
    [[{ id: 1 }, { id: 2 }, { id: 9 }], "check"],
    [[{ id: 9 }], "check"],
    [null, null],
  ])("%j → %j", (images, expected) => {
    expect(reconcileUncertain(known, images)).toBe(expected)
  })
})
