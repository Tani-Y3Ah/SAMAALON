import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, render, screen } from "@testing-library/react"

const { replace, state } = vi.hoisted(() => ({
  replace: vi.fn(),
  state: { params: new URLSearchParams() },
}))

vi.mock("next/navigation", () => ({
  useSearchParams: () => state.params,
  useRouter: () => ({ replace }),
  usePathname: () => "/admin/accommodations/x/edit",
}))

import { AdminToast } from "@/components/admin/AdminToast"

beforeEach(() => {
  replace.mockReset()
  state.params = new URLSearchParams("error=Room+photos+have+changed.&at=1")
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe("AdminToast", () => {
  it("auto-closes an error toast after 5 seconds and clears the query", () => {
    vi.useFakeTimers()
    render(<AdminToast />)
    expect(screen.getByRole("alert")).toBeTruthy()
    expect(screen.getByTestId("toast-progress").style.animationDuration).toBe(
      "5000ms"
    )
    act(() => {
      vi.advanceTimersByTime(4999)
    })
    expect(screen.getByRole("alert")).toBeTruthy()
    expect(replace).not.toHaveBeenCalled()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.queryByRole("alert")).toBeNull()
    expect(replace).toHaveBeenCalledWith("/admin/accommodations/x/edit", {
      scroll: false,
    })
  })

  it("still auto-closes a success toast after 6 seconds", () => {
    state.params = new URLSearchParams("notice=Room+type+updated&at=2")
    vi.useFakeTimers()
    render(<AdminToast />)
    expect(screen.getByRole("status")).toBeTruthy()
    expect(screen.getByTestId("toast-progress").style.animationDuration).toBe(
      "6000ms"
    )
    act(() => {
      vi.advanceTimersByTime(5999)
    })
    expect(screen.getByRole("status")).toBeTruthy()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.queryByRole("status")).toBeNull()
    expect(replace).toHaveBeenCalledWith("/admin/accommodations/x/edit", {
      scroll: false,
    })
  })
})
