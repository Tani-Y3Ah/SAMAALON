export const UPLOAD_ACCEPT = "image/jpeg,image/png,image/webp"
export const MAX_UPLOAD_SIZE = 5 * 1024 * 1024

const allowedTypes = new Set(UPLOAD_ACCEPT.split(","))

export function validateSelectedUploads(
  files: { name: string; type: string; size: number }[]
): { ok: true } | { ok: false; error: string } {
  for (const file of files) {
    if (!allowedTypes.has(file.type)) {
      return {
        ok: false,
        error: `"${file.name}" is not a JPEG, PNG, or WebP image.`,
      }
    }
    if (file.size > MAX_UPLOAD_SIZE) {
      return { ok: false, error: `"${file.name}" is larger than 5MB.` }
    }
  }
  return { ok: true }
}
