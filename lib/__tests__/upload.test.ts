// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { saveUploadedFile, withUploadedFiles } from "../upload"

const originalEnv = { ...process.env }

function mockCloudinary() {
  let counter = 0
  return vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    void init
    if (String(url).endsWith("/upload")) {
      counter += 1
      return new Response(
        JSON.stringify({
          secure_url: `https://res.cloudinary.com/demo/image/upload/v1/photo-${counter}.jpg`,
        }),
        { status: 200 }
      )
    }
    return new Response(JSON.stringify({ result: "ok" }), { status: 200 })
  })
}

describe("Cloudinary uploads", () => {
  const jpeg = new File(
    [new Uint8Array([0xff, 0xd8, 0xff, 0xe0])],
    "photo.other",
    { type: "image/jpeg" }
  )
  const invalid = new File(["not an image"], "photo.jpg", {
    type: "image/jpeg",
  })

  beforeEach(() => {
    process.env.CLOUDINARY_CLOUD_NAME = "demo"
    process.env.CLOUDINARY_API_KEY = "key"
    process.env.CLOUDINARY_API_SECRET = "secret"
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    process.env = { ...originalEnv }
  })

  it("uploads a validated image and returns the Cloudinary URL", async () => {
    const fetchMock = mockCloudinary()
    vi.stubGlobal("fetch", fetchMock)
    expect(await saveUploadedFile(jpeg)).toMatch(
      /^https:\/\/res\.cloudinary\.com\/demo\/image\/upload\/.+\.jpg$/
    )
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.cloudinary.com/v1_1/demo/image/upload",
      expect.objectContaining({ method: "POST" })
    )
  })

  it("rejects MIME types outside the supplied allowlist", async () => {
    await expect(
      saveUploadedFile(jpeg, { allowedTypes: ["image/png"] })
    ).rejects.toThrow("Invalid file type")
  })

  it("validates a batch before uploading any files", async () => {
    const fetchMock = mockCloudinary()
    vi.stubGlobal("fetch", fetchMock)
    const save = vi.fn()
    await expect(withUploadedFiles([jpeg, invalid], save)).rejects.toThrow(
      "File content"
    )
    expect(save).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("removes uploaded images if persistence fails and preserves the original error", async () => {
    const fetchMock = mockCloudinary()
    vi.stubGlobal("fetch", fetchMock)
    const existing = await saveUploadedFile(jpeg)
    const error = new Error("Database unavailable")
    await expect(
      withUploadedFiles([jpeg, jpeg], async (urls) => {
        expect(urls).toHaveLength(2)
        throw error
      })
    ).rejects.toBe(error)
    const destroyCalls = fetchMock.mock.calls.filter(([url]) =>
      String(url).endsWith("/destroy")
    )
    expect(destroyCalls).toHaveLength(2)
    const body = destroyCalls[0][1]?.body as FormData
    expect(String(body.get("public_id"))).toMatch(/^samaalon\/uploads\//)
    expect(existing).toMatch(/^https:\/\/res\.cloudinary\.com\//)
  })

  it("includes Cloudinary's error detail when upload is rejected", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: RequestInfo | URL) =>
        String(url).endsWith("/upload")
          ? new Response(
              JSON.stringify({
                error: {
                  message:
                    'Request forbidden due to missing permissions (actions=["create"])',
                },
              }),
              { status: 403 }
            )
          : new Response(JSON.stringify({ result: "not found" }), {
              status: 200,
            })
      )
    )
    await expect(saveUploadedFile(jpeg)).rejects.toThrow(
      /Photo upload failed: Request forbidden due to missing permissions/
    )
  })

  it("fails clearly when Cloudinary is not configured", async () => {
    delete process.env.CLOUDINARY_CLOUD_NAME
    await expect(saveUploadedFile(jpeg)).rejects.toThrow(
      "Cloudinary is not configured"
    )
  })
})
