import { useState } from "react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter, Link, useNavigate } from "react-router"
import { RouterProvider } from "react-router/dom"
import { describe, expect, it } from "vitest"

import { useLeaveGuard } from "@/components/patterns/use-leave-guard"
import { t } from "@/locales"

const texts = t.common.discard

function Page() {
  const [dirty, setDirty] = useState(false)
  const { dialog, release } = useLeaveGuard(dirty)
  const navigate = useNavigate()
  return (
    <>
      <button onClick={() => setDirty(true)}>edit</button>
      <Link to="/other">leave</Link>
      <Link to="?tab=2">same page</Link>
      <button
        onClick={() => {
          release()
          void navigate("/other")
        }}
      >
        done
      </button>
      {dialog}
    </>
  )
}

function setup() {
  const router = createMemoryRouter(
    [
      { path: "/", element: <Page /> },
      { path: "/other", element: <p>other</p> },
    ],
    { initialEntries: ["/"] }
  )
  render(<RouterProvider router={router} />)
  return { user: userEvent.setup(), router }
}
const click = (user: ReturnType<typeof userEvent.setup>, name: string) =>
  user.click(screen.getByText(name))

function closeTab() {
  const event = new Event("beforeunload", { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

describe("useLeaveGuard", () => {
  it("không có gì dở → đi luôn, đóng tab không hỏi", async () => {
    const { user } = setup()
    expect(closeTab()).toBe(false)
    await click(user, "leave")
    expect(screen.getByText("other")).toBeInTheDocument()
  })

  it("còn dở → hỏi; ở lại thì giữ trang, bỏ thì đi", async () => {
    const { user } = setup()
    await click(user, "edit")
    expect(closeTab()).toBe(true)

    await click(user, "leave")
    expect(
      screen.getByRole("alertdialog", { name: texts.title })
    ).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: texts.keep }))
    expect(screen.getByText("edit")).toBeInTheDocument()

    await click(user, "leave")
    await user.click(screen.getByRole("button", { name: texts.confirm }))
    expect(screen.getByText("other")).toBeInTheDocument()
    expect(closeTab()).toBe(false)
  })

  it("chỉ đổi tham số trên cùng trang → không hỏi", async () => {
    const { user, router } = setup()
    await click(user, "edit")
    await click(user, "same page")
    expect(router.state.location.search).toBe("?tab=2")
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
  })

  it("release() → tự chuyển trang không bị hỏi", async () => {
    const { user } = setup()
    await click(user, "edit")
    await click(user, "done")
    expect(screen.getByText("other")).toBeInTheDocument()
  })
})
