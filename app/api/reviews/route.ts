import { NextRequest, NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createReviewSchema } from "@/lib/validations/review"
import { rateLimit } from "@/lib/rate-limit"
import { uploadReviewPhoto } from "@/lib/cloudinary"

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const beachId = searchParams.get("beachId")
  const accommodationId = searchParams.get("accommodationId")
  const where: Record<string, string> = { status: "APPROVED" }
  if (beachId) where.beachId = beachId
  if (accommodationId) where.accommodationId = accommodationId
  const reviews = await prisma.review.findMany({
    where: where as never,
    include: { user: true },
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

  let photos: string[]
  try {
    photos = await Promise.all(files.map((f) => uploadReviewPhoto(f)))
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Photo upload failed" },
      { status: 400 }
    )
  }

  const visitedAtRaw = String(formData.get("visitedAt") ?? "")
  const parsed = createReviewSchema.safeParse({
    rating: String(formData.get("rating") ?? ""),
    title: String(formData.get("title") ?? ""),
    comment: String(formData.get("comment") ?? ""),
    visitedAt: visitedAtRaw,
    travelType: String(formData.get("travelType") ?? ""),
    photos,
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

  const review = await prisma.$transaction(async (tx) => {
    const r = await tx.review.create({
      data: {
        rating,
        title,
        comment,
        visitedAt: new Date(`${visitedAtRaw}-01T00:00:00.000Z`),
        travelType,
        photos,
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

  revalidatePath("/")
  revalidatePath("/admin/reviews")
  if (beachId) {
    const beach = await prisma.beach.findUnique({
      where: { id: beachId },
      select: { slug: true },
    })
    if (beach) revalidatePath(`/beaches/${beach.slug}`)
    revalidatePath("/beaches")
  }
  if (accommodationId) {
    const acc = await prisma.accommodation.findUnique({
      where: { id: accommodationId },
      select: { slug: true },
    })
    if (acc) revalidatePath(`/accommodations/${acc.slug}`)
  }

  return NextResponse.json(review, { status: 201 })
}
