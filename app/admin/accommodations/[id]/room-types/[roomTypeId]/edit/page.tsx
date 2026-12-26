import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { redirectWithNotice } from "@/lib/adminNotice"
import { notFound } from "next/navigation"
import Link from "next/link"
import { roomTypeSchema } from "@/lib/validations/roomType"
import { withUploadedFiles } from "@/lib/upload"
import { validateRemoteImageUrl } from "@/lib/imageUrl"
import {
  parseKeptImageIds,
  parsePhotoSnapshot,
  photoSnapshot,
  planPhotoChanges,
} from "@/lib/photoChanges"
import {
  assertUniqueGalleryImages,
  assertUniqueUrls,
  DUPLICATE_IMAGE_MESSAGE,
  isDuplicateImageConstraintError,
} from "@/lib/imageGallery"
import { EditRoomTypeForm } from "./EditRoomTypeForm"

async function updateRoomType(formData: FormData) {
  "use server"
  const accommodationId = String(formData.get("accommodationId") ?? "")
  const roomTypeId = String(formData.get("roomTypeId") ?? "")
  const editPath = `/admin/accommodations/${accommodationId}/room-types/${roomTypeId}/edit`
  try {
    const existing = await prisma.roomType.findUnique({
      where: { id: roomTypeId },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        accommodation: { select: { slug: true } },
      },
    })
    if (!existing || existing.accommodationId !== accommodationId)
      throw new Error("Room type not found")

    const loadedSnapshot = parsePhotoSnapshot(formData.get("photoSnapshot"))
    const loadedIds = new Set(loadedSnapshot?.keys() ?? [])
    const keptIds = loadedSnapshot
      ? parseKeptImageIds(formData.getAll("keptImageIds"))
      : null
    const legacyUrl = existing.images.length === 0 ? existing.imageUrl : null
    const keptLegacy = loadedSnapshot
      ? Boolean(legacyUrl) &&
        loadedSnapshot.has("legacy") &&
        Boolean(keptIds?.has("legacy"))
      : Boolean(legacyUrl)

    const rawRemoteUrls = String(formData.get("newRemoteUrls") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
    const newRemoteUrls: string[] = []
    for (const s of rawRemoteUrls) {
      const v = validateRemoteImageUrl(s)
      if (!v.ok) throw new Error(v.error)
      newRemoteUrls.push(v.url)
    }
    const preflightRetained = keptIds
      ? existing.images.filter((img) => keptIds.has(img.id))
      : existing.images
    assertUniqueUrls([
      ...preflightRetained.map((img) => img.url),
      ...(keptLegacy && legacyUrl ? [legacyUrl] : []),
      ...newRemoteUrls,
    ])

    const raw = {
      name: String(formData.get("name") ?? ""),
      description: String(formData.get("description") ?? "") || undefined,
      price: String(formData.get("price") ?? ""),
      maxGuests: String(formData.get("maxGuests") ?? "") || undefined,
      amenities: String(formData.get("amenities") ?? "") || undefined,
      accommodationId,
    }
    const parsed = roomTypeSchema.safeParse(raw)
    if (!parsed.success) throw new Error(parsed.error.issues[0].message)
    const d = parsed.data
    await withUploadedFiles(
      formData.getAll("newUploadedFiles"),
      async (_localUrls, uploads) => {
        const addsPhotos = newRemoteUrls.length > 0 || uploads.length > 0
        const addedImages = [
          ...(keptLegacy && legacyUrl && addsPhotos
            ? [{ url: legacyUrl, contentHash: null }]
            : []),
          ...newRemoteUrls.map((url) => ({ url, contentHash: null })),
          ...uploads.map(({ url, contentHash }) => ({ url, contentHash })),
        ]
        const addedUrls = addedImages.map((image) => image.url)
        await prisma.$transaction(
          async (tx) => {
            const current = await tx.roomType.findUnique({
              where: { id: roomTypeId },
              select: { images: true },
            })
            if (!current) throw new Error("Room type not found")
            const { removedIds, retained, firstSortOrder } = planPhotoChanges({
              loadedIds,
              keptIds,
              currentImages: current.images,
            })
            assertUniqueGalleryImages({
              existing: retained,
              added: addedImages,
            })
            await tx.roomType.update({
              where: { id: roomTypeId },
              data: {
                name: d.name,
                description: d.description ?? null,
                price: d.price,
                maxGuests: d.maxGuests ?? null,
                amenities: d.amenities ?? null,
                imageUrl:
                  retained[0]?.url ??
                  addedUrls[0] ??
                  (keptLegacy ? legacyUrl : null),
                images: {
                  ...(removedIds.length > 0
                    ? { deleteMany: { id: { in: removedIds } } }
                    : {}),
                  ...(addedImages.length > 0
                    ? {
                        create: addedImages.map((image, i) => ({
                          ...image,
                          sortOrder: firstSortOrder + i,
                        })),
                      }
                    : {}),
                },
              },
            })
          },
          { isolationLevel: "Serializable" }
        )
      },
      { existingHashes: preflightRetained.map((img) => img.contentHash) }
    )
    revalidatePath(`/admin/accommodations/${accommodationId}/room-types`)
    revalidatePath(`/accommodations/${existing.accommodation.slug}`)
    revalidatePath("/accommodations")
    revalidatePath("/")
  } catch (e) {
    redirectWithNotice(
      `${editPath}`,
      "error",
      isDuplicateImageConstraintError(e)
        ? DUPLICATE_IMAGE_MESSAGE
        : e instanceof Error
          ? e.message
          : "Failed to update room type"
    )
  }
  redirectWithNotice(editPath, "notice", "Room type updated")
}

export default async function EditRoomTypePage({
  params,
}: {
  params: Promise<{ id: string; roomTypeId: string }>
}) {
  const { id: accommodationId, roomTypeId } = await params
  const [roomType, acc] = await Promise.all([
    prisma.roomType.findUnique({
      where: { id: roomTypeId },
      include: { images: { orderBy: { sortOrder: "asc" } } },
    }),
    prisma.accommodation.findUnique({
      where: { id: accommodationId },
      include: { beach: true },
    }),
  ])
  if (!roomType || !acc) notFound()
  if (roomType.accommodationId !== accommodationId) notFound()

  const roomTypeData = {
    id: roomType.id,
    name: roomType.name,
    description: roomType.description ?? null,
    price: String(roomType.price),
    maxGuests: roomType.maxGuests != null ? String(roomType.maxGuests) : null,
    amenities: roomType.amenities ?? null,
  }

  const initialImages =
    roomType.images.length > 0
      ? roomType.images.map((img) => ({
          id: img.id,
          url: img.url,
          isLocal: img.url.startsWith("/uploads/"),
        }))
      : roomType.imageUrl
        ? [
            {
              id: "legacy",
              url: roomType.imageUrl,
              isLocal: roomType.imageUrl.startsWith("/uploads/"),
            },
          ]
        : []

  const snapshot = photoSnapshot(roomType.images, roomType.imageUrl)

  return (
    <div>
      <Link
        href={`/admin/accommodations/${accommodationId}/room-types`}
        className="text-muted-foreground hover:text-foreground text-sm"
      >
        ← Back to Room Types
      </Link>
      <h1 className="mt-2 text-xl font-bold">
        Edit Room Type: {roomType.name} — {acc.name}
      </h1>
      <EditRoomTypeForm
        key={snapshot}
        accommodationId={accommodationId}
        roomType={roomTypeData}
        initialImages={initialImages}
        photoSnapshot={snapshot}
        updateRoomType={updateRoomType}
      />
    </div>
  )
}
