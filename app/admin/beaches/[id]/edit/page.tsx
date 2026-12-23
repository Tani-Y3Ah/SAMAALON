import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { redirectWithNotice } from "@/lib/adminNotice"
import { beachSchema } from "@/lib/validations/beach"
import Link from "next/link"
import { withUploadedFiles } from "@/lib/upload"
import { validateRemoteImageUrl } from "@/lib/imageUrl"
import { photoSnapshot } from "@/lib/photoChanges"
import {
  assertUniqueGalleryImages,
  assertUniqueUrls,
  DUPLICATE_IMAGE_MESSAGE,
  isDuplicateImageConstraintError,
} from "@/lib/imageGallery"
import { EditBeachForm } from "./EditBeachForm"

async function updateBeach(formData: FormData) {
  "use server"
  const id = String(formData.get("id") ?? "")
  const editPath = `/admin/beaches/${id}/edit`
  try {
    const existing = await prisma.beach.findUnique({
      where: { id },
      include: { images: true },
    })
    if (!existing) throw new Error("Beach not found")

    // --- kept ids from client (optimistic removal) ---
    const hasKeptInput = formData.has("keptImageIds")
    const keptIds = new Set(
      formData
        .getAll("keptImageIds")
        .filter((v): v is string => typeof v === "string")
    )
    const effectiveExisting = hasKeptInput
      ? existing.images.filter((img) => keptIds.has(img.id))
      : existing.images

    // --- new remote URLs from textarea ---
    const newUrlStr = String(formData.get("newRemoteUrls") ?? "").trim()
    const rawRemoteUrls = newUrlStr
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
    const newRemoteUrls: string[] = []
    for (const s of rawRemoteUrls) {
      const v = validateRemoteImageUrl(s)
      if (!v.ok) throw new Error(v.error)
      newRemoteUrls.push(v.url)
    }
    assertUniqueUrls([
      ...effectiveExisting.map((img) => img.url),
      ...newRemoteUrls,
    ])

    const raw = {
      name: String(formData.get("name") ?? ""),
      slug: String(formData.get("slug") ?? ""),
      location: String(formData.get("location") ?? ""),
      description: String(formData.get("description") ?? ""),
      entranceFee: formData.get("entranceFee")
        ? String(formData.get("entranceFee"))
        : undefined,
      openingHours: String(formData.get("openingHours") ?? "") || undefined,
      contactInfo: String(formData.get("contactInfo") ?? "") || undefined,
      latitude: formData.get("latitude")
        ? String(formData.get("latitude"))
        : undefined,
      longitude: formData.get("longitude")
        ? String(formData.get("longitude"))
        : undefined,
      googleMapsUrl: String(formData.get("googleMapsUrl") ?? "") || undefined,
    }
    const parsed = beachSchema.safeParse(raw)
    if (!parsed.success) throw new Error(parsed.error.issues[0].message)
    const d = parsed.data

    await withUploadedFiles(
      formData.getAll("newUploadedFiles"),
      async (newLocalPaths, uploads) => {
        const added = [
          ...newRemoteUrls.map((url) => ({ url, contentHash: null })),
          ...uploads.map(({ url, contentHash }) => ({ url, contentHash })),
        ]
        try {
          await prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM "Beach" WHERE id = ${id} FOR UPDATE`
            const current = await tx.beach.findUnique({
              where: { id },
              include: { images: true },
            })
            if (!current) throw new Error("Beach not found")
            const retained = hasKeptInput
              ? current.images.filter((img) => keptIds.has(img.id))
              : current.images
            const removedIds = current.images
              .filter((img) => !retained.some((r) => r.id === img.id))
              .map((img) => img.id)
            assertUniqueGalleryImages({ existing: retained, added })
            const firstSortOrder =
              retained.reduce((max, img) => Math.max(max, img.sortOrder), -1) +
              1
            await tx.beach.update({
              where: { id },
              data: {
                name: d.name,
                slug: d.slug,
                location: d.location,
                description: d.description,
                entranceFee: d.entranceFee ?? (null as never),
                openingHours: d.openingHours,
                contactInfo: d.contactInfo,
                latitude: d.latitude ?? (null as never),
                longitude: d.longitude ?? (null as never),
                googleMapsUrl: d.googleMapsUrl || null,
                images: {
                  ...(removedIds.length > 0
                    ? { deleteMany: { id: { in: removedIds } } }
                    : {}),
                  ...(added.length > 0
                    ? {
                        create: added.map((image, i) => ({
                          ...image,
                          sortOrder: firstSortOrder + i,
                        })),
                      }
                    : {}),
                },
              } as never,
            })
          })
        } catch (e: unknown) {
          if (isDuplicateImageConstraintError(e)) {
            throw new Error(DUPLICATE_IMAGE_MESSAGE)
          }
          const err = e as { code?: string }
          if (err.code === "P2002") throw new Error("Slug already taken")
          throw e
        }
      },
      {
        existingHashes: effectiveExisting.map((img) => img.contentHash),
      }
    )
    revalidatePath("/admin/beaches")
    revalidatePath("/beaches")
    revalidatePath("/")
    revalidatePath(`/beaches/${d.slug}`)
  } catch (e) {
    redirectWithNotice(
      `${editPath}`,
      "error",
      e instanceof Error ? e.message : "Failed to update beach"
    )
  }
  redirectWithNotice(`/admin/beaches`, "notice", "Beach updated")
}

export default async function EditBeachPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const beach = await prisma.beach.findUnique({
    where: { id },
    include: { images: true },
  })
  if (!beach) return <p className="p-4 text-sm">Beach not found</p>

  const beachData = {
    id: beach.id,
    name: beach.name,
    slug: beach.slug,
    location: beach.location,
    description: beach.description,
    entranceFee: beach.entranceFee != null ? String(beach.entranceFee) : null,
    openingHours: beach.openingHours ?? null,
    contactInfo: beach.contactInfo ?? null,
    googleMapsUrl: beach.googleMapsUrl ?? null,
    latitude: beach.latitude != null ? String(beach.latitude) : null,
    longitude: beach.longitude != null ? String(beach.longitude) : null,
  }

  const initialImages = (
    (beach.images as unknown as { id: string; url: string }[]) || []
  ).map((img) => ({
    id: img.id,
    url: img.url,
    isLocal: img.url.startsWith("/uploads/"),
  }))

  const snapshot = photoSnapshot(initialImages)

  return (
    <div>
      <Link
        href="/admin/beaches"
        className="text-muted-foreground hover:text-foreground text-sm"
      >
        ← Back to Beaches
      </Link>
      <h1 className="mt-2 text-xl font-bold">Edit Beach: {beach.name}</h1>
      <EditBeachForm
        key={snapshot}
        beach={beachData}
        initialImages={initialImages}
        updateBeach={updateBeach}
      />
    </div>
  )
}
