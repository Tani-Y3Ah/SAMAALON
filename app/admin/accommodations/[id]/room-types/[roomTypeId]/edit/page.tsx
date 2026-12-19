import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { redirectWithNotice } from "@/lib/adminNotice"
import { notFound } from "next/navigation"
import Link from "next/link"
import { roomTypeSchema } from "@/lib/validations/roomType"
import { withUploadedFiles } from "@/lib/upload"
import { validateRemoteImageUrl } from "@/lib/imageUrl"
import { EditRoomTypeForm } from "./EditRoomTypeForm"

function photoSnapshot(room: {
  images: { id: string; url: string }[]
  imageUrl: string | null
}) {
  const entries = room.images
    .map(({ id, url }) => [id, url])
    .sort(([a], [b]) => a.localeCompare(b))
  return JSON.stringify(
    entries.length > 0 || !room.imageUrl ? entries : [["legacy", room.imageUrl]]
  )
}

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

    const submittedSnapshot = formData.get("photoSnapshot")
    const keptIds = formData.getAll("keptImageIds")
    const snapshot = photoSnapshot(existing)
    const legacy = existing.images.length === 0 ? existing.imageUrl : null
    const currentIds = new Set(existing.images.map(({ id }) => id))
    if (legacy) currentIds.add("legacy")
    if (
      (submittedSnapshot !== null && submittedSnapshot !== snapshot) ||
      keptIds.some((id) => typeof id !== "string" || !currentIds.has(id)) ||
      (submittedSnapshot === null && keptIds.includes("legacy"))
    ) {
      throw new Error(
        "Room photos have changed. Reload the form and try again."
      )
    }
    const kept = submittedSnapshot === null ? currentIds : new Set(keptIds)
    const retained = existing.images.filter(({ id }) => kept.has(id))
    const keptLegacy = kept.has("legacy") ? legacy : null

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
      async (localUrls) => {
        const added = [...newRemoteUrls, ...localUrls]
        if (keptLegacy && added.length > 0) added.unshift(keptLegacy)
        const firstSortOrder =
          retained.reduce((max, image) => Math.max(max, image.sortOrder), -1) +
          1
        await prisma.$transaction(
          async (tx) => {
            const current = await tx.roomType.findUnique({
              where: { id: roomTypeId },
              select: { images: true, imageUrl: true },
            })
            if (!current || photoSnapshot(current) !== snapshot) {
              throw new Error(
                "Room photos have changed. Reload the form and try again."
              )
            }
            await tx.roomType.update({
              where: { id: roomTypeId },
              data: {
                name: d.name,
                description: d.description ?? null,
                price: d.price,
                maxGuests: d.maxGuests ?? null,
                amenities: d.amenities ?? null,
                imageUrl: retained[0]?.url ?? keptLegacy ?? added[0] ?? null,
                images: {
                  deleteMany: {
                    id: {
                      in: existing.images
                        .filter(({ id }) => !kept.has(id))
                        .map(({ id }) => id),
                    },
                  },
                  create: added.map((url, i) => ({
                    url,
                    sortOrder: firstSortOrder + i,
                  })),
                },
              },
            })
          },
          { isolationLevel: "Serializable" }
        )
      }
    )
    revalidatePath(`/admin/accommodations/${accommodationId}/room-types`)
    revalidatePath(`/accommodations/${existing.accommodation.slug}`)
    revalidatePath("/accommodations")
    revalidatePath("/")
  } catch (e) {
    redirectWithNotice(
      `${editPath}`,
      "error",
      e instanceof Error ? e.message : "Failed to update room type"
    )
  }
  redirectWithNotice(
    `/admin/accommodations/${accommodationId}/room-types`,
    "notice",
    "Room type updated"
  )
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
        accommodationId={accommodationId}
        roomType={roomTypeData}
        initialImages={initialImages}
        photoSnapshot={photoSnapshot(roomType)}
        updateRoomType={updateRoomType}
      />
    </div>
  )
}
