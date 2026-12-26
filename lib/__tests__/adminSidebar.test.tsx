import { afterEach, describe, expect, it, vi } from "vitest"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react"

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/beaches",
}))

import { AdminSidebar } from "@/components/admin/AdminSidebar"

afterEach(cleanup)

describe("AdminSidebar", () => {
  it("opens the mobile drawer, marks the active link, and closes on Escape", () => {
    render(<AdminSidebar />)

    const openButton = screen.getByRole("button", {
      name: "Open admin navigation",
    })
    expect(screen.queryByRole("dialog")).toBeNull()

    fireEvent.click(openButton)

    const dialog = screen.getByRole("dialog", { name: "Admin navigation" })
    const activeLink = within(dialog).getByRole("link", {
      name: "Beaches & Coves",
    })
    expect(activeLink.getAttribute("aria-current")).toBe("page")
    expect(document.body.style.overflow).toBe("hidden")

    fireEvent.keyDown(document, { key: "Escape" })

    expect(screen.queryByRole("dialog")).toBeNull()
    expect(document.body.style.overflow).toBe("")
    expect(document.activeElement).toBe(openButton)
  })
})
