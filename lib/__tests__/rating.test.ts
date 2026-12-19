import { describe, expect, it } from "vitest"
import { ratingSummary } from "../rating"

describe("ratingSummary", () => {
  it("returns null with no ratings", () => {
    expect(ratingSummary([])).toBeNull()
  })

  it("averages ratings and counts them", () => {
    expect(ratingSummary([5, 4, 4])).toEqual({ average: 13 / 3, count: 3 })
  })

  it("handles a single rating", () => {
    expect(ratingSummary([3])).toEqual({ average: 3, count: 1 })
  })
})
