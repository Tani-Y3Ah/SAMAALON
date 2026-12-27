import { afterEach, describe, expect, it, vi } from "vitest"
import type { FormEvent } from "react"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"

import {
  AdminFilterSelect,
  AdminSearchAutocomplete,
} from "@/components/admin/AdminSearchAutocomplete"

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

  it("does not select hidden suggestions while a new search is loading", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ suggestions: ["Bantayan Beach"] }), {
        headers: { "Content-Type": "application/json" },
      })
    )

    render(
      <AdminSearchAutocomplete
        name="q"
        entity="beaches"
        placeholder="Search beaches"
      />
    )

    const input = screen.getByPlaceholderText("Search beaches")
    fireEvent.change(input, { target: { value: "b" } })
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Bantayan Beach" })
      ).toBeTruthy()
    })

    fireEvent.change(input, { target: { value: "ba" } })
    expect(screen.getByText("Searching...")).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Bantayan Beach" })).toBeNull()

    fireEvent.keyDown(input, { key: "ArrowDown" })
    fireEvent.keyDown(input, { key: "Enter" })
    expect((input as HTMLInputElement).value).toBe("ba")
  })

  it("clears the typed search with the X icon", () => {
    render(
      <AdminSearchAutocomplete
        name="q"
        entity="beaches"
        placeholder="Search beaches"
      />
    )

    const input = screen.getByPlaceholderText("Search beaches")
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull()

    fireEvent.change(input, { target: { value: "white beach" } })
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }))

    expect((input as HTMLInputElement).value).toBe("")
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull()
  })

  it("resets the applied search filter with the X icon", () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ suggestions: [] }), {
        headers: { "Content-Type": "application/json" },
      })
    )
    const submitted: string[] = []

    render(
      <form
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault()
          submitted.push(
            String(new FormData(event.currentTarget).get("q") ?? "")
          )
        }}
      >
        <AdminSearchAutocomplete
          name="q"
          defaultValue="beach"
          entity="beaches"
          placeholder="Search beaches"
        />
      </form>
    )

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }))

    expect(
      (screen.getByPlaceholderText("Search beaches") as HTMLInputElement).value
    ).toBe("")
    expect(submitted).toEqual([""])
  })

  it("submits the chosen suggestion", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ suggestions: ["Bantayan Beach"] }), {
        headers: { "Content-Type": "application/json" },
      })
    )
    const submitted: string[] = []

    render(
      <form
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault()
          submitted.push(
            String(new FormData(event.currentTarget).get("q") ?? "")
          )
        }}
      >
        <AdminSearchAutocomplete
          name="q"
          entity="beaches"
          placeholder="Search beaches"
        />
      </form>
    )

    fireEvent.change(screen.getByPlaceholderText("Search beaches"), {
      target: { value: "ban" },
    })
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Bantayan Beach" })
      ).toBeTruthy()
    })
    fireEvent.click(screen.getByRole("button", { name: "Bantayan Beach" }))

    expect(
      (screen.getByPlaceholderText("Search beaches") as HTMLInputElement).value
    ).toBe("Bantayan Beach")
    expect(submitted).toEqual(["Bantayan Beach"])
  })

  it("truncates suggestions to the search query length limit", async () => {
    const longSuggestion = "a".repeat(120)
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ suggestions: [longSuggestion] }), {
        headers: { "Content-Type": "application/json" },
      })
    )
    const submitted: string[] = []

    render(
      <form
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault()
          submitted.push(
            String(new FormData(event.currentTarget).get("q") ?? "")
          )
        }}
      >
        <AdminSearchAutocomplete
          name="q"
          entity="reviews"
          placeholder="Search reviews"
        />
      </form>
    )

    fireEvent.change(screen.getByPlaceholderText("Search reviews"), {
      target: { value: "a" },
    })
    await waitFor(() => {
      expect(screen.getByRole("button", { name: longSuggestion })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole("button", { name: longSuggestion }))

    expect(
      (screen.getByPlaceholderText("Search reviews") as HTMLInputElement).value
    ).toBe("a".repeat(100))
    expect(submitted).toEqual(["a".repeat(100)])
  })

  it("submits the form when a filter select changes", () => {
    const submitted: string[] = []
    render(
      <form
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault()
          submitted.push(
            String(new FormData(event.currentTarget).get("categoryId") ?? "")
          )
        }}
      >
        <AdminFilterSelect name="categoryId" defaultValue="">
          <option value="">All Categories</option>
          <option value="category-1">Guides</option>
        </AdminFilterSelect>
      </form>
    )

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "category-1" },
    })

    expect(submitted).toEqual(["category-1"])
  })
})
