import { validateUpload } from "@/lib/upload"
import { uploadCloudinaryImage } from "@/lib/cloudinaryUpload"

export async function uploadReviewPhoto(file: File) {
  const prepared = await validateUpload(file)
  return uploadCloudinaryImage(
    prepared,
    `samaalon/reviews/${crypto.randomUUID()}`
  )
}
