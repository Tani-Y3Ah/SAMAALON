import { describe, expect, it } from "vitest"
import {
  assertUniqueGalleryImages,
  assertUniqueUrls,
  DUPLICATE_IMAGE_MESSAGE,
  isDuplicateImageConstraintError,
} from "../imageGallery"

describe("gallery duplicate guards", () => {
  it("rejects a duplicate URL within the combined gallery", () => {
    expect(() =>
      assertUniqueUrls(["https://x/a.jpg", "https://x/a.jpg"])
    ).toThrow("already in the gallery")
  })

  it("rejects an added hash that matches an existing gallery image", () => {
    expect(() =>
      assertUniqueGalleryImages({
        existing: [
          { url: "https://x/a.jpg", contentHash: "hash-a" },
          { url: "https://x/legacy.jpg", contentHash: null },
        ],
        added: [{ url: "https://x/b.jpg", contentHash: "hash-a" }],
      })
    ).toThrow(DUPLICATE_IMAGE_MESSAGE)
  })

  it("rejects duplicate URLs against kept images and within new images", () => {
    expect(() =>
      assertUniqueGalleryImages({
        existing: [{ url: "https://x/a.jpg", contentHash: null }],
        added: [{ url: "https://x/a.jpg", contentHash: null }],
      })
    ).toThrow("already in the gallery")
  })

  it("allows new images in a gallery whose existing rows have no hashes", () => {
    expect(() =>
      assertUniqueGalleryImages({
        existing: [{ url: "https://x/a.jpg", contentHash: null }],
        added: [{ url: "https://x/b.jpg", contentHash: "hash-b" }],
      })
    ).not.toThrow()
  })

  it("rejects duplicate content within the same batch", () => {
    expect(() =>
      assertUniqueGalleryImages({
        existing: [],
        added: [
          { url: "https://x/a.jpg", contentHash: "same" },
          { url: "https://x/b.jpg", contentHash: "same" },
        ],
      })
    ).toThrow("same image more than once")
  })

  it("maps Prisma image uniqueness violations to the duplicate guard", () => {
    expect(
      isDuplicateImageConstraintError({
        code: "P2002",
        meta: { target: ["beachId", "url"] },
      })
    ).toBe(true)
    expect(
      isDuplicateImageConstraintError({
        code: "P2002",
        meta: { target: ["beachId", "contentHash"] },
      })
    ).toBe(true)
    expect(
      isDuplicateImageConstraintError({
        code: "P2002",
        meta: { target: ["slug"] },
      })
    ).toBe(false)
    expect(isDuplicateImageConstraintError(new Error("boom"))).toBe(false)
  })
})
