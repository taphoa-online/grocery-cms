import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { InlineBanner } from "@/components/patterns/inline-banner"
import { TopProgress } from "@/components/patterns/top-progress"
import { TraceId } from "@/components/patterns/trace-id"
import { t } from "@/locales"

describe("InlineBanner", () => {
  it("danger là role alert, có mã tra cứu và hành động", () => {
    render(
      <InlineBanner
        tone="danger"
        title="Chưa tải được"
        traceId="abc-123"
        action={<button>Thử lại</button>}
      />
    )
    const banner = screen.getByRole("alert")
    expect(banner).toHaveTextContent("Chưa tải được")
    expect(banner).toHaveTextContent(t.common.traceId("abc-123"))
    expect(screen.getByRole("button", { name: "Thử lại" })).toBeInTheDocument()
  })

  it.each(["warning", "info", "success"] as const)(
    "%s là role status",
    (tone) => {
      render(<InlineBanner tone={tone} title="Lưu ý" />)
      expect(screen.getByRole("status")).toHaveAttribute("data-tone", tone)
    }
  )

  it("không có traceId thì không hiện dòng mã tra cứu", () => {
    render(<InlineBanner tone="info" title="Lưu ý" traceId={null} />)
    expect(
      screen.queryByRole("button", { name: t.common.copyTraceId })
    ).not.toBeInTheDocument()
  })
})

describe("TraceId", () => {
  it("sao chép mã vào clipboard và đổi nhãn nút", async () => {
    const user = userEvent.setup()
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue(undefined)
    render(<TraceId id="trace-9" />)

    await user.click(screen.getByRole("button", { name: t.common.copyTraceId }))
    expect(writeText).toHaveBeenCalledWith("trace-9")
    expect(
      screen.getByRole("button", { name: t.common.copied })
    ).toBeInTheDocument()
  })

  it("clipboard bị chặn thì giữ nguyên nhãn, không văng lỗi", async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
      new Error("denied")
    )
    render(<TraceId id="trace-9" />)

    await user.click(screen.getByRole("button", { name: t.common.copyTraceId }))
    expect(
      screen.getByRole("button", { name: t.common.copyTraceId })
    ).toBeInTheDocument()
  })

  it("id null thì không hiện gì", () => {
    const { container } = render(<TraceId id={null} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe("TopProgress", () => {
  it("chỉ hiện khi active", () => {
    const { rerender } = render(<TopProgress active={false} />)
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument()
    rerender(<TopProgress active />)
    expect(
      screen.getByRole("progressbar", { name: t.common.loading })
    ).toBeInTheDocument()
  })
})
