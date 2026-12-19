// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  saveUploadedFile,
  uploadReviewPhoto,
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

  it("removes uploaded images if persistence fails and preserves the original error", async () => {
    const fetchMock = mockSupabase()
    vi.stubGlobal("fetch", fetchMock)
    const existing = await saveUploadedFile(jpeg)
    const error = new Error("Database unavailable")
    await expect(
      withUploadedFiles([jpeg, jpeg], async (urls) => {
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
    const pending = withUploadedFiles([jpeg, jpeg], async (urls) => urls)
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
    await expect(withUploadedFiles([jpeg, jpeg], save)).rejects.toThrow(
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
