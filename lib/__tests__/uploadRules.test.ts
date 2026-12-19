import { describe, expect, it } from "vitest"
import { MAX_UPLOAD_SIZE, validateSelectedUploads } from "../uploadRules"

const file = (type: string, size: number, name = "photo") => ({
  name,
  type,
  size,
})

describe("validateSelectedUploads", () => {
  it("accepts JPEG, PNG, and WebP within 5MB", () => {
    expect(
      validateSelectedUploads([
        file("image/jpeg", 1000),
        file("image/png", MAX_UPLOAD_SIZE),
        file("image/webp", 2000),
      ])
    ).toEqual({ ok: true })
  })

  it("rejects unsupported types such as HEIC", () => {
    const result = validateSelectedUploads([
      file("image/heic", 1000, "IMG.HEIC"),
    ])
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain("IMG.HEIC")
  })

  it("rejects files larger than 5MB", () => {
    const result = validateSelectedUploads([
      file("image/jpeg", MAX_UPLOAD_SIZE + 1, "big.jpg"),
    ])
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain("big.jpg")
  })
})
