import crypto from "node:crypto"
import {
  cleanUpUploads,
  validateUpload,
  writeValidatedUpload,
} from "@/lib/upload"

export async function uploadReviewPhoto(file: File) {
  const prepared = await validateUpload(file)
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET

  if (!cloudName || !apiKey || !apiSecret) {
    return writeValidatedUpload(prepared)
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/image`
  async function request(
    action: "upload" | "destroy",
    fields: Record<string, string>,
    photo?: File
  ) {
    const params = new URLSearchParams({
      ...fields,
      timestamp: Math.floor(Date.now() / 1000).toString(),
    })
    params.sort()
    const signature = crypto
      .createHash("sha256")
      .update(
        [...params].map(([key, value]) => `${key}=${value}`).join("&") +
          apiSecret
      )
      .digest("hex")

    const body = new FormData()
    for (const [key, value] of params) body.append(key, value)
    body.append("api_key", apiKey!)
    body.append("signature", signature)
    if (photo) body.append("file", photo)
    return fetch(`${endpoint}/${action}`, { method: "POST", body })
  }

  const publicId = `samaalon/reviews/${crypto.randomUUID()}`
  const remove = async () => {
    const res = await request("destroy", { public_id: publicId })
    if (!res.ok) throw new Error("Cloudinary photo cleanup failed")
    const { result } = (await res.json()) as { result?: string }
    if (result !== "ok" && result !== "not found") {
      throw new Error("Cloudinary photo cleanup failed")
    }
  }

  try {
    const res = await request("upload", { public_id: publicId }, file)
    if (!res.ok) throw new Error("Photo upload failed")
    const data = (await res.json()) as { secure_url?: string }
    if (!data.secure_url) throw new Error("Photo upload failed")
    return { url: data.secure_url, remove }
  } catch (error) {
    await cleanUpUploads([remove])
    throw error
  }
}
