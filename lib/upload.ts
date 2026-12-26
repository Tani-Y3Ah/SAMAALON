import { createHash } from "node:crypto"
import { uploadStorageImage } from "@/lib/supabaseStorage"
import {
  assertUniqueBatchHashes,
  DUPLICATE_IMAGE_MESSAGE,
  DUPLICATE_REVIEW_PHOTO_MESSAGE,
  DuplicateImageError,
} from "@/lib/imageGallery"

const formats = {
  "image/jpeg": {
    ext: "jpg",
    matches: (b: Buffer) =>
      b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  },
  "image/png": {
    ext: "png",
    matches: (b: Buffer) =>
      b
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  "image/webp": {
    ext: "webp",
    matches: (b: Buffer) =>
      b.subarray(0, 4).equals(Buffer.from("RIFF")) &&
      b.subarray(8, 12).equals(Buffer.from("WEBP")),
  },
}
type ImageType = keyof typeof formats
type UploadOptions = { maxSize?: number; allowedTypes?: string[] }

export type PreparedUpload = {
  buffer: Buffer
  ext: string
  contentHash: string
}
export type UploadedImage = {
  url: string
  contentHash: string
  remove: () => Promise<void>
}

export async function validateUpload(
  file: Blob,
  {
    maxSize = 5 * 1024 * 1024,
    allowedTypes = Object.keys(formats),
  }: UploadOptions = {}
): Promise<PreparedUpload> {
  if (file.size > maxSize) {
    throw new Error(
      `File too large: ${(file.size / 1024 / 1024).toFixed(1)}MB (max ${maxSize / 1024 / 1024}MB)`
    )
  }
  if (!allowedTypes.includes(file.type) || !Object.hasOwn(formats, file.type)) {
    throw new Error(`Invalid file type. Allowed: ${allowedTypes.join(", ")}`)
  }
  const format = formats[file.type as ImageType]
  const buffer = Buffer.from(await file.arrayBuffer())
  if (!format.matches(buffer))
    throw new Error("File content does not match its image type")
  const contentHash = createHash("sha256").update(buffer).digest("hex")
  return { buffer, ext: format.ext, contentHash }
}

export async function cleanUpUploads(cleanups: (() => Promise<void>)[]) {
  for (const result of await Promise.allSettled(
    cleanups.map(async (cleanup) => cleanup())
  )) {
    if (result.status === "rejected")
      console.error("Upload cleanup failed", result.reason)
  }
}

export async function writeValidatedUpload(
  prepared: PreparedUpload,
  folder: "admin" | "reviews" = "admin"
): Promise<UploadedImage> {
  const uploaded = await uploadStorageImage(
    prepared,
    `${folder}/${crypto.randomUUID()}.${prepared.ext}`
  )
  return { ...uploaded, contentHash: prepared.contentHash }
}

async function uploadPrepared(
  prepared: PreparedUpload[],
  folder: "admin" | "reviews"
): Promise<UploadedImage[]> {
  const results = await Promise.allSettled(
    prepared.map((file) => writeValidatedUpload(file, folder))
  )
  const uploads = results.flatMap((result) =>
    result.status === "fulfilled" ? [result.value] : []
  )
  const failed = results.find(
    (result): result is PromiseRejectedResult => result.status === "rejected"
  )
  if (failed) {
    await cleanUpUploads(uploads.map(({ remove }) => remove))
    throw failed.reason
  }
  return uploads
}

export async function uploadReviewPhoto(file: File) {
  return writeValidatedUpload(await validateUpload(file), "reviews")
}

export async function uploadReviewPhotos(files: File[]) {
  const prepared = await Promise.all(files.map((file) => validateUpload(file)))
  assertUniqueBatchHashes(
    prepared.map((file) => file.contentHash),
    DUPLICATE_REVIEW_PHOTO_MESSAGE
  )
  return uploadPrepared(prepared, "reviews")
}

export async function saveUploadedFile(file: Blob, options?: UploadOptions) {
  return (await writeValidatedUpload(await validateUpload(file, options))).url
}

type WithUploadedFilesOptions = {
  existingHashes?: Iterable<string | null | undefined>
  duplicateMessage?: string
}

export async function withUploadedFiles<T>(
  entries: FormDataEntryValue[],
  save: (urls: string[], uploads: UploadedImage[]) => Promise<T>,
  options: WithUploadedFilesOptions = {}
) {
  const files = entries.filter(
    (entry): entry is File => entry instanceof File && entry.size > 0
  )
  const prepared = await Promise.all(files.map((file) => validateUpload(file)))
  assertUniqueBatchHashes(prepared.map((file) => file.contentHash))
  const existingHashes = new Set(
    [...(options.existingHashes ?? [])].filter((hash): hash is string =>
      Boolean(hash)
    )
  )
  if (prepared.some((file) => existingHashes.has(file.contentHash))) {
    throw new DuplicateImageError(
      options.duplicateMessage ?? DUPLICATE_IMAGE_MESSAGE
    )
  }
  const uploads = await uploadPrepared(prepared, "admin")
  try {
    return await save(
      uploads.map(({ url }) => url),
      uploads
    )
  } catch (error) {
    await cleanUpUploads(uploads.map(({ remove }) => remove))
    throw error
  }
}
