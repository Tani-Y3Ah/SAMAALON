import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { redirectWithNotice } from "@/lib/adminNotice"
import Link from "next/link"
import { withUploadedFiles } from "@/lib/upload"
import { validateRemoteImageUrl } from "@/lib/imageUrl"
import { EditAccommodationForm } from "./EditAccommodationForm"

function photoSnapshot(images: { id: string; url: string }[]) {
  return JSON.stringify(
    images
      .map(({ id, url }) => [id, url])
      .sort(([a], [b]) => a.localeCompare(b))
  )
}

async function updateAccommodation(formData: FormData) {
  "use server"
  const id = String(formData.get("id") ?? "")
  const editPath = `/admin/accommodations/${id}/edit`
  try {
    const existing = await prisma.accommodation.findUnique({
      where: { id },
      include: { images: true },
    })
    if (!existing) throw new Error("Accommodation not found")

    const snapshot = photoSnapshot(existing.images)
    const submittedSnapshot = formData.get("photoSnapshot")
    const keptIds = formData.getAll("keptImageIds")
    const keptIdSet = new Set(keptIds)
    if (
      submittedSnapshot !== snapshot ||
      keptIds.some(
        (kept) =>
          typeof kept !== "string" ||
          !existing.images.some((img) => img.id === kept)
      )
    ) {
      throw new Error(
        "Accommodation photos have changed. Reload the form and try again."
      )
    }
    const retained = existing.images.filter((img) => keptIdSet.has(img.id))
    const removedIds = existing.images
      .filter((img) => !keptIdSet.has(img.id))
      .map((img) => img.id)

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

    const raw = {
      name: String(formData.get("name") ?? ""),
      slug: String(formData.get("slug") ?? ""),
      beachId: String(formData.get("beachId") ?? ""),
      facebookUrl: String(formData.get("facebookUrl") ?? ""),
      description: String(formData.get("description") ?? ""),
      priceRange: String(formData.get("priceRange") ?? "") || undefined,
      contactInfo: String(formData.get("contactInfo") ?? "") || undefined,
      checkInTime: String(formData.get("checkInTime") ?? "") || undefined,
      checkOutTime: String(formData.get("checkOutTime") ?? "") || undefined,
      maxGuests: formData.get("maxGuests")
        ? String(formData.get("maxGuests"))
        : undefined,
    }

    const parsed = (
      await import("@/lib/validations/accommodation")
    ).accommodationSchema.safeParse({
      name: raw.name,
      slug: raw.slug,
      description: raw.description || raw.name,
      facebookUrl: raw.facebookUrl,
      beachId: raw.beachId,
    })
    if (!parsed.success) throw new Error(parsed.error.issues[0].message)

    try {
      await withUploadedFiles(
        formData.getAll("newUploadedFiles"),
        async (newLocalPaths) => {
          const added = [...newRemoteUrls, ...newLocalPaths]
          await prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM "Accommodation" WHERE id = ${id} FOR UPDATE`
            const current = await tx.accommodation.findUnique({
              where: { id },
              include: { images: true },
            })
            if (!current) throw new Error("Accommodation not found")
            if (photoSnapshot(current.images) !== snapshot) {
              throw new Error(
                "Accommodation photos have changed. Reload the form and try again."
              )
            }
            const firstSortOrder =
              retained.reduce(
                (max, image) => Math.max(max, image.sortOrder),
                -1
              ) + 1
            await tx.accommodation.update({
              where: { id },
              data: {
                name: raw.name,
                slug: raw.slug,
                beachId: raw.beachId,
                facebookUrl: raw.facebookUrl,
                description: raw.description || raw.name,
                priceRange: raw.priceRange,
                contactInfo: raw.contactInfo,
                checkInTime: raw.checkInTime,
                checkOutTime: raw.checkOutTime,
                maxGuests: raw.maxGuests
                  ? Number(raw.maxGuests)
                  : (null as never),
                images: {
                  ...(removedIds.length > 0
                    ? { deleteMany: { id: { in: removedIds } } }
                    : {}),
                  ...(added.length > 0
                    ? {
                        create: added.map((url, i) => ({
                          url,
                          sortOrder: firstSortOrder + i,
                        })),
                      }
                    : {}),
                },
              } as never,
            })
          })
        }
      )
    } catch (e: unknown) {
      const err = e as { code?: string }
      if (err.code === "P2002") throw new Error("Slug already taken")
      throw e
    }
    revalidatePath("/admin/accommodations")
    revalidatePath(`/admin/accommodations/${id}/room-types`)
    revalidatePath(`/accommodations/${existing.slug}`)
    revalidatePath("/accommodations")
    revalidatePath("/")
  } catch (e) {
    redirectWithNotice(
      `${editPath}`,
      "error",
      e instanceof Error ? e.message : "Failed to update accommodation"
    )
  }
  redirectWithNotice(`/admin/accommodations`, "notice", "Accommodation updated")
}

export default async function EditAccommodationPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [acc, beaches] = await Promise.all([
    prisma.accommodation.findUnique({
      where: { id },
      include: { images: true, beach: true },
    }),
    prisma.beach.findMany({ orderBy: { name: "asc" } }),
  ])
  if (!acc) return <p className="p-4 text-sm">Accommodation not found</p>

  const accommodationData = {
    id: acc.id,
    name: acc.name,
    slug: acc.slug,
    beachId: acc.beachId,
    description: acc.description,
    priceRange: acc.priceRange ?? null,
    facebookUrl: acc.facebookUrl,
    contactInfo: acc.contactInfo ?? null,
    checkInTime: acc.checkInTime ?? null,
    checkOutTime: acc.checkOutTime ?? null,
    maxGuests: acc.maxGuests != null ? String(acc.maxGuests) : null,
  }

  const beachOptions = beaches.map((b) => ({ id: b.id, name: b.name }))
  const initialImages = (
    (acc.images as unknown as { id: string; url: string }[]) || []
  ).map((img) => ({
    id: img.id,
    url: img.url,
    isLocal: img.url.startsWith("/uploads/"),
  }))

  return (
    <div>
      <Link
        href="/admin/accommodations"
        className="text-muted-foreground hover:text-foreground text-sm"
      >
        ← Back to Accommodations
      </Link>
      <h1 className="mt-2 text-xl font-bold">Edit Accommodation: {acc.name}</h1>
      <EditAccommodationForm
        accommodation={accommodationData}
        beaches={beachOptions}
        initialImages={initialImages}
        photoSnapshot={photoSnapshot(acc.images)}
        updateAccommodation={updateAccommodation}
      />
    </div>
  )
}
