import crypto from "node:crypto"

export type PreparedImage = { buffer: Buffer; ext: string }

type Credentials = {
  cloudName: string
  apiKey: string
  apiSecret: string
}

function credentials(): Credentials {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary is not configured")
  }
  return { cloudName, apiKey, apiSecret }
}

function signedRequest(
  { cloudName, apiKey, apiSecret }: Credentials,
  action: "upload" | "destroy",
  fields: Record<string, string>,
  file?: { buffer: Buffer; ext: string }
) {
  const params = new URLSearchParams({
    ...fields,
    timestamp: Math.floor(Date.now() / 1000).toString(),
  })
  params.sort()
  const signature = crypto
    .createHash("sha256")
    .update(
      [...params].map(([key, value]) => `${key}=${value}`).join("&") + apiSecret
    )
    .digest("hex")

  const body = new FormData()
  for (const [key, value] of params) body.append(key, value)
  body.append("api_key", apiKey)
  body.append("signature", signature)
  if (file) {
    const mime = file.ext === "jpg" ? "image/jpeg" : `image/${file.ext}`
    body.append(
      "file",
      new Blob([new Uint8Array(file.buffer)], { type: mime }),
      `upload.${file.ext}`
    )
  }
  return fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/${action}`, {
    method: "POST",
    body,
  })
}

export async function uploadCloudinaryImage(
  prepared: PreparedImage,
  publicId: string
): Promise<{ url: string; remove: () => Promise<void> }> {
  const creds = credentials()
  const remove = async () => {
    const res = await signedRequest(creds, "destroy", { public_id: publicId })
    if (!res.ok) throw new Error("Cloudinary photo cleanup failed")
    const { result } = (await res.json()) as { result?: string }
    if (result !== "ok" && result !== "not found") {
      throw new Error("Cloudinary photo cleanup failed")
    }
  }

  try {
    const res = await signedRequest(
      creds,
      "upload",
      { public_id: publicId },
      prepared
    )
    const data = (await res.json().catch(() => null)) as {
      secure_url?: string
      error?: { message?: string }
    } | null
    if (!res.ok || !data?.secure_url) {
      const detail = data?.error?.message
      throw new Error(
        detail ? `Photo upload failed: ${detail}` : "Photo upload failed"
      )
    }
    return { url: data.secure_url, remove }
  } catch (error) {
    console.error("Cloudinary upload failed", error)
    try {
      await remove()
    } catch (cleanupError) {
      console.error("Upload cleanup failed", cleanupError)
    }
    throw error
  }
}
