export const DUPLICATE_IMAGE_MESSAGE =
  "This image is already in the gallery. Choose a different photo."
export const DUPLICATE_BATCH_MESSAGE =
  "You selected the same image more than once."
export const DUPLICATE_REVIEW_PHOTO_MESSAGE =
  "You selected the same photo more than once."
export const DUPLICATE_URL_MESSAGE = "This image URL is already in the gallery."

export class DuplicateImageError extends Error {}

export function assertUniqueUrls(
  urls: string[],
  message = DUPLICATE_URL_MESSAGE
) {
  if (new Set(urls).size !== urls.length) throw new DuplicateImageError(message)
}

export function assertUniqueBatchHashes(
  hashes: string[],
  message = DUPLICATE_BATCH_MESSAGE
) {
  if (new Set(hashes).size !== hashes.length) {
    throw new DuplicateImageError(message)
  }
}

export function assertUniqueGalleryImages({
  existing,
  added,
}: {
  existing: { url: string; contentHash?: string | null }[]
  added: { url: string; contentHash?: string | null }[]
}) {
  assertUniqueUrls([
    ...existing.map((image) => image.url),
    ...added.map((image) => image.url),
  ])
  const existingHashes = new Set(
    existing
      .map((image) => image.contentHash)
      .filter((hash): hash is string => Boolean(hash))
  )
  if (
    added.some(
      (image) => image.contentHash && existingHashes.has(image.contentHash)
    )
  ) {
    throw new DuplicateImageError(DUPLICATE_IMAGE_MESSAGE)
  }
  assertUniqueBatchHashes(
    added
      .map((image) => image.contentHash)
      .filter((hash): hash is string => Boolean(hash))
  )
}

export function isDuplicateImageConstraintError(error: unknown) {
  const err = error as { code?: string; meta?: unknown } | null
  if (err?.code !== "P2002") return false
  const meta = JSON.stringify(err.meta ?? {})
  return meta.includes("contentHash") || meta.includes("url")
}
