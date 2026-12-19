import { NextRequest, NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createReviewSchema } from "@/lib/validations/review"
import { rateLimit } from "@/lib/rate-limit"
import { cleanUpUploads, uploadReviewPhoto } from "@/lib/upload"

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const beachId = searchParams.get("beachId")
  const accommodationId = searchParams.get("accommodationId")
  const where: Record<string, string> = { status: "APPROVED" }
  if (beachId) where.beachId = beachId
  if (accommodationId) where.accommodationId = accommodationId
  const reviews = await prisma.review.findMany({
    where: where as never,
    include: { user: { select: { name: true, image: true } } },
    orderBy: { createdAt: "desc" },
    take: 20,
  })
  return NextResponse.json(reviews)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const userId = (session.user as unknown as { id: string }).id
  if (!rateLimit(`review:${userId}`, 5, 60_000))
    return NextResponse.json({ error: "Rate limited" }, { status: 429 })

  const formData = await req.formData()
  const files = formData
    .getAll("photos")
    .filter((f): f is File => f instanceof File && f.size > 0)
  if (files.length > 5)
    return NextResponse.json(
      { error: "You can upload up to 5 photos" },
      { status: 400 }
    )
  if (String(formData.get("agreement") ?? "") !== "true")
    return NextResponse.json(
      { error: "Please accept the review policy agreement" },
      { status: 400 }
    )

  const visitedAtRaw = String(formData.get("visitedAt") ?? "")
  const parsed = createReviewSchema.safeParse({
    rating: String(formData.get("rating") ?? ""),
    title: String(formData.get("title") ?? ""),
    comment: String(formData.get("comment") ?? ""),
    visitedAt: visitedAtRaw,
    travelType: String(formData.get("travelType") ?? ""),
    beachId: String(formData.get("beachId") ?? "") || undefined,
    accommodationId: String(formData.get("accommodationId") ?? "") || undefined,
  })
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 }
    )

  const { rating, title, comment, travelType, beachId, accommodationId } =
    parsed.data

  // enforce 1 review per target per user (Phase 5 exit)
  const existing = await prisma.review.findFirst({
    where: {
      userId,
      beachId: beachId ?? null,
      accommodationId: accommodationId ?? null,
    } as never,
  })
  if (existing)
    return NextResponse.json(
      { error: "Already reviewed this target" },
      { status: 409 }
    )

  const target = beachId
    ? await prisma.beach.findUnique({
        where: { id: beachId },
        select: { slug: true },
      })
    : await prisma.accommodation.findUnique({
        where: { id: accommodationId },
        select: { slug: true },
      })
  if (!target)
    return NextResponse.json(
      { error: "Review target not found" },
      { status: 404 }
    )

  const results = await Promise.allSettled(
    files.map((file) => uploadReviewPhoto(file))
  )
  const failed = results.find(
    (result): result is PromiseRejectedResult => result.status === "rejected"
  )
  const uploads = results.flatMap((result) =>
    result.status === "fulfilled" ? [result.value] : []
  )
  const cleanup = () => cleanUpUploads(uploads.map(({ remove }) => remove))
  if (failed) {
    await cleanup()
    return NextResponse.json(
      {
        error:
          failed.reason instanceof Error
            ? failed.reason.message
            : "Photo upload failed",
      },
      { status: 400 }
    )
  }

  const review = await prisma
    .$transaction(async (tx) => {
      // Lock the target so concurrent approvals cannot overwrite each other's aggregate counts.
      if (beachId) {
        await tx.$queryRaw`SELECT id FROM "Beach" WHERE id = ${beachId} FOR UPDATE`
      } else if (accommodationId) {
        await tx.$queryRaw`SELECT id FROM "Accommodation" WHERE id = ${accommodationId} FOR UPDATE`
      }
      const r = await tx.review.create({
        data: {
          rating,
          title,
          comment,
          visitedAt: new Date(`${visitedAtRaw}-01T00:00:00.000Z`),
          travelType,
          photos: uploads.map(({ url }) => url),
          userId,
          beachId,
          accommodationId,
          status: "APPROVED",
        } as never,
      })
      if (beachId) {
        const agg = await tx.review.aggregate({
          where: { beachId, status: "APPROVED" },
          _avg: { rating: true },
          _count: { rating: true },
        })
        await tx.beach.update({
          where: { id: beachId },
          data: {
            avgRating: agg._avg.rating ?? (null as never),
            reviewCount: agg._count.rating,
          },
        })
      }
      if (accommodationId) {
        const agg = await tx.review.aggregate({
          where: { accommodationId, status: "APPROVED" },
          _avg: { rating: true },
          _count: { rating: true },
        })
        await tx.accommodation.update({
          where: { id: accommodationId },
          data: {
            avgRating: agg._avg.rating ?? (null as never),
            reviewCount: agg._count.rating,
          },
        })
      }
      return r
    })
    .catch(async (error: unknown) => {
      await cleanup()
      throw error
    })

  revalidatePath("/")
  revalidatePath("/admin/reviews")
  if (beachId) {
    revalidatePath(`/beaches/${target.slug}`)
    revalidatePath("/beaches")
  } else {
    revalidatePath(`/accommodations/${target.slug}`)
  }

  return NextResponse.json(review, { status: 201 })
}
