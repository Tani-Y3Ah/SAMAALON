import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/beaches",
}))

import { AdminCreateModal } from "@/components/admin/AdminCreateModal"

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.setAttribute("open", "")
    },
  })
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.removeAttribute("open")
    },
  })
})

afterEach(cleanup)

describe("AdminCreateModal", () => {
  it("opens the create form in a dialog and closes it with Escape", () => {
    render(
      <AdminCreateModal
        triggerLabel="Create Beach"
        title="Create Beach"
        submitLabel="Create Beach"
        action={vi.fn()}
      >
        <label>
          Name
          <input name="name" />
        </label>
      </AdminCreateModal>
    )

    const trigger = screen.getByRole("button", { name: "Create Beach" })
    expect(screen.queryByRole("dialog")).toBeNull()

    fireEvent.click(trigger)

    const dialog = screen.getByRole("dialog", { name: "Create Beach" })
    expect(within(dialog).getByRole("textbox", { name: "Name" })).toBeTruthy()
    expect(document.body.style.overflow).toBe("hidden")

    fireEvent(dialog, new Event("cancel", { cancelable: true }))

    expect(screen.queryByRole("dialog")).toBeNull()
    expect(document.body.style.overflow).toBe("")
    expect(document.activeElement).toBe(trigger)
  })

  it("closes only when press and release both land on the backdrop", () => {
    render(
      <AdminCreateModal
        triggerLabel="Create Beach"
        title="Create Beach"
        submitLabel="Create Beach"
        action={vi.fn()}
      >
        <label>
          Name
          <input name="name" />
        </label>
      </AdminCreateModal>
    )

    fireEvent.click(screen.getByRole("button", { name: "Create Beach" }))
    const dialog = screen.getByRole("dialog", { name: "Create Beach" })
    const input = within(dialog).getByRole("textbox", { name: "Name" })

    fireEvent.pointerDown(input)
    fireEvent.pointerUp(dialog)
    fireEvent.click(dialog)
    expect(screen.getByRole("dialog", { name: "Create Beach" })).toBeTruthy()

    fireEvent.pointerDown(dialog)
    fireEvent.pointerUp(input)
    fireEvent.click(dialog)
    expect(screen.getByRole("dialog", { name: "Create Beach" })).toBeTruthy()

    fireEvent.pointerDown(input)
    fireEvent.pointerUp(input)
    fireEvent.click(dialog)
    expect(screen.getByRole("dialog", { name: "Create Beach" })).toBeTruthy()

    fireEvent.pointerDown(dialog)
    fireEvent.pointerUp(dialog)
    fireEvent.click(dialog)
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("submits the filled fields through the form action", async () => {
    const action = vi.fn()
    render(
      <AdminCreateModal
        triggerLabel="Create Post"
        title="Create Post"
        submitLabel="Create Post"
        action={action}
      >
        <label>
          Title
          <input name="title" />
        </label>
      </AdminCreateModal>
    )

    fireEvent.click(screen.getByRole("button", { name: "Create Post" }))
    const dialog = screen.getByRole("dialog", { name: "Create Post" })
    fireEvent.change(within(dialog).getByRole("textbox", { name: "Title" }), {
      target: { value: "Hidden Beach Guide" },
    })
    fireEvent.click(within(dialog).getByRole("button", { name: "Create Post" }))

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1))
    const data = action.mock.calls[0][0] as FormData
    expect(data.get("title")).toBe("Hidden Beach Guide")
  })
})
