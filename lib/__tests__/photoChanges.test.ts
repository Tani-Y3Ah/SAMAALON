import { describe, expect, it } from "vitest"
import {
  parseKeptImageIds,
  parsePhotoSnapshot,
  photoSnapshot,
  planPhotoChanges,
} from "../photoChanges"

describe("photoSnapshot", () => {
  it("is stable regardless of image order", () => {
    const a = { id: "b", url: "https://x/b.jpg" }
    const b = { id: "a", url: "https://x/a.jpg" }
    expect(photoSnapshot([a, b])).toBe(photoSnapshot([b, a]))
  })

  it("records a legacy image only when there are no image rows", () => {
    expect(JSON.parse(photoSnapshot([], "/uploads/legacy.jpg"))).toEqual([
      ["legacy", "/uploads/legacy.jpg"],
    ])
    expect(
      JSON.parse(
        photoSnapshot(
          [{ id: "a", url: "/uploads/a.jpg" }],
          "/uploads/legacy.jpg"
        )
      )
    ).toEqual([["a", "/uploads/a.jpg"]])
    expect(JSON.parse(photoSnapshot([], null))).toEqual([])
  })
})

describe("snapshot parsing", () => {
  it("parses a valid snapshot into a map", () => {
    const map = parsePhotoSnapshot(
      '[["a","/uploads/a.jpg"],["b","/uploads/b.jpg"]]'
    )
    expect(map?.get("a")).toBe("/uploads/a.jpg")
    expect(map?.size).toBe(2)
  })

  it("returns null for missing or malformed snapshots", () => {
    expect(parsePhotoSnapshot(null)).toBeNull()
    expect(parsePhotoSnapshot("not json")).toBeNull()
    expect(parsePhotoSnapshot('{"a":1}')).toBeNull()
    expect(parsePhotoSnapshot('[["a"]]')).toBeNull()
    expect(parsePhotoSnapshot('[["a", 1]]')).toBeNull()
  })

  it("keeps only string ids from the form", () => {
    expect([
      ...parseKeptImageIds(["a", new File(["x"], "f.jpg"), "b"]),
    ]).toEqual(["a", "b"])
  })
})

describe("planPhotoChanges", () => {
  const current = [
    { id: "a", url: "/uploads/a.jpg", sortOrder: 0 },
    { id: "b", url: "/uploads/b.jpg", sortOrder: 1 },
    { id: "c", url: "/uploads/c.jpg", sortOrder: 2 },
  ]

  it("removes only loaded images the form dropped and preserves newer images", () => {
    const plan = planPhotoChanges({
      loadedIds: new Set(["a", "b"]),
      keptIds: new Set(["a"]),
      currentImages: current,
    })
    expect(plan.removedIds).toEqual(["b"])
    expect(plan.retained.map(({ id }) => id)).toEqual(["a", "c"])
    expect(plan.firstSortOrder).toBe(3)
  })

  it("keeps everything when no snapshot was submitted", () => {
    const plan = planPhotoChanges({
      loadedIds: new Set(["a", "b"]),
      keptIds: null,
      currentImages: current,
    })
    expect(plan.removedIds).toEqual([])
    expect(plan.retained.map(({ id }) => id)).toEqual(["a", "b", "c"])
    expect(plan.firstSortOrder).toBe(3)
  })

  it("never deletes the legacy pseudo image id", () => {
    const plan = planPhotoChanges({
      loadedIds: new Set(["legacy", "a"]),
      keptIds: new Set(["a"]),
      currentImages: [current[0]],
    })
    expect(plan.removedIds).toEqual([])
  })

  it("starts new images at zero when no rows remain", () => {
    const plan = planPhotoChanges({
      loadedIds: new Set(["a"]),
      keptIds: new Set(),
      currentImages: [current[0]],
    })
    expect(plan.removedIds).toEqual(["a"])
    expect(plan.retained).toEqual([])
    expect(plan.firstSortOrder).toBe(0)
  })

  it("ignores loaded ids that were already deleted concurrently", () => {
    const plan = planPhotoChanges({
      loadedIds: new Set(["a", "gone"]),
      keptIds: new Set(["a"]),
      currentImages: [current[0]],
    })
    expect(plan.removedIds).toEqual(["gone"])
    expect(plan.retained.map(({ id }) => id)).toEqual(["a"])
    expect(plan.firstSortOrder).toBe(1)
  })
})
