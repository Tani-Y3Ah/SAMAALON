// @vitest-environment node
import { mkdtemp, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { saveUploadedFile, withUploadedFiles } from "../upload"

describe("local uploads", () => {
  const originalDir = process.cwd()
  let dir: string
  const jpeg = new File(
    [new Uint8Array([0xff, 0xd8, 0xff, 0xe0])],
    "photo.other",
    { type: "image/jpeg" }
  )
  const invalid = new File(["not an image"], "photo.jpg", {
    type: "image/jpeg",
  })

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "samaalon-uploads-"))
    process.chdir(dir)
  })

  afterEach(async () => {
    process.chdir(originalDir)
    await rm(dir, { recursive: true, force: true })
  })

  it("chooses the extension from the accepted MIME type", async () => {
    expect(await saveUploadedFile(jpeg)).toMatch(/^\/uploads\/.+\.jpg$/)
  })

  it("rejects MIME types outside the supplied allowlist", async () => {
    await expect(
      saveUploadedFile(jpeg, { allowedTypes: ["image/png"] })
    ).rejects.toThrow("Invalid file type")
  })

  it("validates a batch before writing any files", async () => {
    const save = vi.fn()
    await expect(withUploadedFiles([jpeg, invalid], save)).rejects.toThrow(
      "File content"
    )
    expect(save).not.toHaveBeenCalled()
    expect(await readdir(dir)).toEqual([])
  })

  it("removes new files if persistence fails and preserves the original error", async () => {
    const existing = await saveUploadedFile(jpeg)
    const error = new Error("Database unavailable")
    await expect(
      withUploadedFiles([jpeg, jpeg], async (urls) => {
        expect(urls).toHaveLength(2)
        expect(await readdir("public/uploads")).toHaveLength(3)
        throw error
      })
    ).rejects.toBe(error)
    expect(await readdir("public/uploads")).toEqual([
      existing.split("/").at(-1),
    ])
  })
})
