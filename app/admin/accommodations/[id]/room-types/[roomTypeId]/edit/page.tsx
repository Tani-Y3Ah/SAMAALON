import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { notFound } from "next/navigation"
import Link from "next/link"
import { roomTypeSchema } from "@/lib/validations/roomType"
import { saveUploadedFile } from "@/lib/upload"
import { validateRemoteImageUrl } from "@/lib/imageUrl"
import { EditRoomTypeForm } from "./EditRoomTypeForm"

async function updateRoomType(formData: FormData) {
  "use server"
  const accommodationId = String(formData.get("accommodationId") ?? "")
  const roomTypeId = String(formData.get("roomTypeId") ?? "")
  const existing = await prisma.roomType.findUnique({
    where: { id: roomTypeId },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      accommodation: { select: { slug: true } },
    },
  })
  if (!existing) throw new Error("Room type not found")

  const keptIds = formData.getAll("keptImageIds") as string[]
  const existingUrls: string[] = existing.images
    .filter((img) => keptIds.includes(img.id))
    .map((img) => img.url)
  if (
    existing.images.length === 0 &&
    existing.imageUrl &&
    keptIds.includes("legacy")
  ) {
    existingUrls.push(existing.imageUrl)
  }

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

  const uploadedFiles = formData.getAll("newUploadedFiles") as File[]
  const newLocalPaths: string[] = []
  for (const f of uploadedFiles) {
    if (!f || typeof f.name !== "string" || f.size === 0) continue
    newLocalPaths.push(await saveUploadedFile(f, { maxSize: 5 * 1024 * 1024 }))
  }

  const allUrls = [...existingUrls, ...newRemoteUrls, ...newLocalPaths]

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
  try {
    await prisma.roomType.update({
      where: { id: roomTypeId },
      data: {
        name: d.name,
        description: d.description ?? null,
        price: d.price,
        maxGuests: d.maxGuests ?? null,
        amenities: d.amenities ?? null,
        imageUrl: allUrls[0] ?? null,
        images: {
          deleteMany: {},
          create: allUrls.map((url, i) => ({ url, sortOrder: i })),
        },
      } as never,
    })
  } catch (e: unknown) {
    throw e
  }
  revalidatePath(`/admin/accommodations/${accommodationId}/room-types`)
  revalidatePath(`/accommodations/${existing.accommodation.slug}`)
  revalidatePath("/accommodations")
  revalidatePath("/")
  redirect(`/admin/accommodations/${accommodationId}/room-types`)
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
        updateRoomType={updateRoomType}
      />
    </div>
  )
}
