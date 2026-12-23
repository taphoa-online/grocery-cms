import { describe, expect, it } from "vitest"

import { t } from "@/locales"

import type { UploadReason, UploadStatus } from "./types"
import { uploadStatusText } from "./upload-text"

const { status, reasons } = t.products.images

describe("uploadStatusText", () => {
  it.each<[UploadStatus, UploadReason | null, number | null, string]>([
    ["queued", null, null, status.queued],
    ["uploading", null, null, status.uploading],
    ["uploading", null, 0.456, status.uploadingPercent(46)],
    ["saved", null, 1, status.saved],
    ["uncertain", "connection", null, status.uncertain],
    ["rejected", "tooLarge", null, reasons.tooLarge],
    ["check", "maybeSaved", null, reasons.maybeSaved],
    ["stopped", "stopped", null, reasons.stopped],
    ["failed", null, null, reasons.server],
  ])("%s / %s", (s, reason, progress, expected) => {
    expect(uploadStatusText({ status: s, reason, progress })).toBe(expected)
  })
})
