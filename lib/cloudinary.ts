import crypto from "node:crypto"
import { saveUploadedFile } from "@/lib/upload"

const MAX_SIZE = 5 * 1024 * 1024
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"]

// shortcut: falls back to local /uploads/ when Cloudinary env vars are unset.
// Set CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET before deploying for persistent photos.
export async function uploadReviewPhoto(file: File): Promise<string> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET

  if (!cloudName || !apiKey || !apiSecret) {
    return saveUploadedFile(file, {
      maxSize: MAX_SIZE,
      allowedTypes: ALLOWED_TYPES,
    })
  }

  if (file.size > MAX_SIZE) throw new Error("Photo must be 5MB or smaller")
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Photo must be a JPEG, PNG, or WebP image")
  }

  const timestamp = Math.floor(Date.now() / 1000).toString()
  const folder = "samaalon/reviews"
  // Cloudinary accepts SHA-256 signatures by default.
  const signature = crypto
    .createHash("sha256")
    .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
    .digest("hex")

  const body = new FormData()
  body.append("file", file)
  body.append("api_key", apiKey)
  body.append("timestamp", timestamp)
  body.append("folder", folder)
  body.append("signature", signature)

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: "POST", body }
  )
  if (!res.ok) throw new Error("Photo upload failed")
  const data = (await res.json()) as { secure_url?: string }
  if (!data.secure_url) throw new Error("Photo upload failed")
  return data.secure_url
}
