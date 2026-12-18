import { mkdir, unlink, writeFile } from "node:fs/promises"
import { join } from "node:path"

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
const uploadDir = join("public", "uploads")

export async function validateUpload(
  file: Blob,
  {
    maxSize = 5 * 1024 * 1024,
    allowedTypes = Object.keys(formats),
  }: UploadOptions = {}
) {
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
  return { buffer, ext: format.ext }
}

export async function cleanUpUploads(cleanups: (() => Promise<void>)[]) {
  for (const result of await Promise.allSettled(
    cleanups.map(async (cleanup) => cleanup())
  )) {
    if (result.status === "rejected")
      console.error("Upload cleanup failed", result.reason)
  }
}

export async function writeValidatedUpload({
  buffer,
  ext,
}: Awaited<ReturnType<typeof validateUpload>>) {
  await mkdir(uploadDir, { recursive: true })
  const name = `${crypto.randomUUID()}-${Date.now()}.${ext}`
  const dest = join(uploadDir, name)
  const remove = async () => {
    try {
      await unlink(dest)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
    }
  }
  try {
    await writeFile(dest, buffer, { flag: "wx" })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST")
      await cleanUpUploads([remove])
    throw error
  }
  return { url: `/uploads/${name}`, remove }
}

export async function saveUploadedFile(file: Blob, options?: UploadOptions) {
  return (await writeValidatedUpload(await validateUpload(file, options))).url
}

export async function withUploadedFiles<T>(
  entries: FormDataEntryValue[],
  save: (urls: string[]) => Promise<T>
) {
  const files = entries.filter(
    (entry): entry is File => entry instanceof File && entry.size > 0
  )
  const prepared = await Promise.all(files.map((file) => validateUpload(file)))
  const uploads: Awaited<ReturnType<typeof writeValidatedUpload>>[] = []
  try {
    for (const file of prepared) uploads.push(await writeValidatedUpload(file))
    return await save(uploads.map(({ url }) => url))
  } catch (error) {
    await cleanUpUploads(uploads.map(({ remove }) => remove))
    throw error
  }
}
