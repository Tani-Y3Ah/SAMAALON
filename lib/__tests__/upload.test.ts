// @vitest-environment node
import { createHash } from "node:crypto"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  saveUploadedFile,
  uploadReviewPhoto,
  uploadReviewPhotos,
  validateUpload,
  withUploadedFiles,
} from "../upload"

const originalEnv = { ...process.env }

function mockSupabase() {
  return vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    if (init?.method === "DELETE") return new Response(null, { status: 200 })
    return new Response(JSON.stringify({ Key: "uploads/admin/x.jpg" }), {
      status: 200,
    })
  })
}

describe("Supabase uploads", () => {
  const jpeg = new File(
    [new Uint8Array([0xff, 0xd8, 0xff, 0xe0])],
    "photo.other",
    { type: "image/jpeg" }
  )
  const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x01])
  const jpegB = new File([jpegBytes], "same-image-different-name.jpg", {
    type: "image/jpeg",
  })
  const jpegC = new File(
    [new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x02])],
    "different.jpg",
    { type: "image/jpeg" }
  )
  const invalid = new File(["not an image"], "photo.jpg", {
    type: "image/jpeg",
  })

  beforeEach(() => {
    process.env.SUPABASE_URL = "https://demo.supabase.co"
    process.env.SUPABASE_SERVICE_ROLE_KEY = "eyJ.service.key"
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    process.env = { ...originalEnv }
  })

  it("uploads a validated image and returns its public Supabase URL", async () => {
    const fetchMock = mockSupabase()
    vi.stubGlobal("fetch", fetchMock)
    expect(await saveUploadedFile(jpeg)).toMatch(
      /^https:\/\/demo\.supabase\.co\/storage\/v1\/object\/public\/uploads\/admin\/.+\.jpg$/
    )
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(
        /^https:\/\/demo\.supabase\.co\/storage\/v1\/object\/uploads\/admin\/.+\.jpg$/
      ),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          apikey: "eyJ.service.key",
          Authorization: "Bearer eyJ.service.key",
          "Content-Type": "image/jpeg",
        }),
      })
    )
  })

  it("authenticates new sb_secret_ keys with the apikey header only", async () => {
    process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test"
    const fetchMock = mockSupabase()
    vi.stubGlobal("fetch", fetchMock)
    await saveUploadedFile(jpeg)
    const headers = fetchMock.mock.calls[0][1]?.headers as Record<
      string,
      string
    >
    expect(headers.apikey).toBe("sb_secret_test")
    expect(headers.Authorization).toBeUndefined()
  })

  it("stores review photos under the reviews prefix", async () => {
    vi.stubGlobal("fetch", mockSupabase())
    expect((await uploadReviewPhoto(jpeg)).url).toMatch(
      /^https:\/\/demo\.supabase\.co\/storage\/v1\/object\/public\/uploads\/reviews\/.+\.jpg$/
    )
  })

  it("rejects MIME types outside the supplied allowlist", async () => {
    await expect(
      saveUploadedFile(jpeg, { allowedTypes: ["image/png"] })
    ).rejects.toThrow("Invalid file type")
  })

  it("validates a batch before uploading any files", async () => {
    const fetchMock = mockSupabase()
    vi.stubGlobal("fetch", fetchMock)
    const save = vi.fn()
    await expect(withUploadedFiles([jpeg, invalid], save)).rejects.toThrow(
      "File content"
    )
    expect(save).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("computes a SHA-256 content hash from the validated file bytes", async () => {
    const prepared = await validateUpload(jpegB)
    expect(prepared.contentHash).toBe(
      createHash("sha256").update(jpegBytes).digest("hex")
    )
    const renamed = await validateUpload(jpegB)
    const different = await validateUpload(jpegC)
    expect(renamed.contentHash).toBe(prepared.contentHash)
    expect(different.contentHash).not.toBe(prepared.contentHash)
  })

  it("rejects duplicate content within one upload batch before uploading", async () => {
    const fetchMock = mockSupabase()
    vi.stubGlobal("fetch", fetchMock)
    const save = vi.fn()
    await expect(withUploadedFiles([jpegB, jpegB], save)).rejects.toThrow(
      "same image more than once"
    )
    expect(fetchMock).not.toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
  })

  it("rejects an upload whose content hash already exists in the gallery before uploading", async () => {
    const fetchMock = mockSupabase()
    vi.stubGlobal("fetch", fetchMock)
    const existing = await validateUpload(jpegB)
    const save = vi.fn()
    await expect(
      withUploadedFiles([jpegB], save, {
        existingHashes: [existing.contentHash],
      })
    ).rejects.toThrow("already in the gallery")
    expect(fetchMock).not.toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
  })

  it("allows visually similar but different images with different hashes", async () => {
    vi.stubGlobal("fetch", mockSupabase())
    const uploads = await withUploadedFiles(
      [jpegB, jpegC],
      async (_urls, images) => images.map((image) => image.contentHash)
    )
    expect(new Set(uploads).size).toBe(2)
  })

  it("passes content hashes to persistence and reports them", async () => {
    vi.stubGlobal("fetch", mockSupabase())
    const result = await withUploadedFiles([jpegB], async (urls, images) => ({
      urls,
      images,
    }))
    const expected = (await validateUpload(jpegB)).contentHash
    expect(result.urls).toHaveLength(1)
    expect(result.images[0].contentHash).toBe(expected)
  })

  it("rejects duplicate review photos within one submission before uploading", async () => {
    const fetchMock = mockSupabase()
    vi.stubGlobal("fetch", fetchMock)
    await expect(uploadReviewPhotos([jpegB, jpegB])).rejects.toThrow(
      "same photo more than once"
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("allows the same photo content across separate review submissions", async () => {
    vi.stubGlobal("fetch", mockSupabase())
    await expect(uploadReviewPhotos([jpegB])).resolves.toHaveLength(1)
    await expect(uploadReviewPhotos([jpegB])).resolves.toHaveLength(1)
  })

  it("removes uploaded images if persistence fails and preserves the original error", async () => {
    const fetchMock = mockSupabase()
    vi.stubGlobal("fetch", fetchMock)
    const existing = await saveUploadedFile(jpeg)
    const error = new Error("Database unavailable")
    await expect(
      withUploadedFiles([jpegB, jpegC], async (urls) => {
        expect(urls).toHaveLength(2)
        throw error
      })
    ).rejects.toBe(error)
    const deleteCalls = fetchMock.mock.calls.filter(
      ([, init]) => init?.method === "DELETE"
    )
    expect(deleteCalls).toHaveLength(2)
    expect(String(deleteCalls[0][0])).toMatch(
      /^https:\/\/demo\.supabase\.co\/storage\/v1\/object\/uploads\/admin\//
    )
    expect(existing).toMatch(
      /^https:\/\/demo\.supabase\.co\/storage\/v1\/object\/public\/uploads\//
    )
  })

  it("uploads multiple files in parallel", async () => {
    let active = 0
    let maxActive = 0
    const release: (() => void)[] = []
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === "DELETE")
          return new Response(null, { status: 200 })
        active += 1
        maxActive = Math.max(maxActive, active)
        await new Promise<void>((resolve) => release.push(resolve))
        active -= 1
        return new Response(JSON.stringify({ Key: "uploads/admin/x.jpg" }), {
          status: 200,
        })
      })
    )
    const pending = withUploadedFiles([jpegB, jpegC], async (urls) => urls)
    await vi.waitFor(() => expect(release).toHaveLength(2))
    release.forEach((resolve) => resolve())
    await expect(pending).resolves.toHaveLength(2)
    expect(maxActive).toBe(2)
  })

  it("cleans up successful uploads when a sibling upload fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    let posts = 0
    const fetchMock = vi.fn(
      async (_url: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === "DELETE")
          return new Response(null, { status: 200 })
        posts += 1
        return posts === 1
          ? new Response(JSON.stringify({ Key: "uploads/admin/ok.jpg" }), {
              status: 200,
            })
          : new Response(JSON.stringify({ message: "Upload rejected" }), {
              status: 400,
            })
      }
    )
    vi.stubGlobal("fetch", fetchMock)
    const save = vi.fn()
    await expect(withUploadedFiles([jpegB, jpegC], save)).rejects.toThrow(
      "Photo upload failed: Upload rejected"
    )
    expect(save).not.toHaveBeenCalled()
    const [okUrl] = fetchMock.mock.calls[0]
    expect(fetchMock).toHaveBeenCalledWith(
      okUrl,
      expect.objectContaining({ method: "DELETE" })
    )
  })

  it("includes Supabase's error detail when upload is rejected", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) =>
        init?.method === "DELETE"
          ? new Response(null, { status: 404 })
          : new Response(
              JSON.stringify({
                statusCode: "400",
                error: "Bucket not found",
                message: "Bucket not found",
              }),
              { status: 400 }
            )
      )
    )
    await expect(saveUploadedFile(jpeg)).rejects.toThrow(
      /Photo upload failed: Bucket not found/
    )
  })

  it("fails clearly when Supabase storage is not configured", async () => {
    delete process.env.SUPABASE_URL
    await expect(saveUploadedFile(jpeg)).rejects.toThrow(
      "Supabase storage is not configured"
    )
  })
})
