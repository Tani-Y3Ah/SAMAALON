import { afterEach, describe, expect, it, vi } from "vitest"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"

import { AdminSearchAutocomplete } from "@/components/admin/AdminSearchAutocomplete"

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe("AdminSearchAutocomplete", () => {
  it("only shows suggestions that start with the typed letters", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          suggestions: ["White Beach", "Bantayan Beach", "Boat Cove"],
        }),
        { headers: { "Content-Type": "application/json" } }
      )
    )

    render(
      <AdminSearchAutocomplete
        name="q"
        entity="beaches"
        placeholder="Search beaches"
      />
    )

    fireEvent.change(screen.getByPlaceholderText("Search beaches"), {
      target: { value: "b" },
    })

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Bantayan Beach" })
      ).toBeTruthy()
    })
    expect(screen.getByRole("button", { name: "Boat Cove" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "White Beach" })).toBeNull()
  })
})
