import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/adminAuth"
import { searchParamsSchema } from "@/lib/validations/search"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Ban, Flag, Search, ShieldCheck, Star, UserRound } from "lucide-react"

async function blockReviewer(formData: FormData) {
  "use server"
  const admin = await requireAdmin()
  const userId = String(formData.get("userId") ?? "")
  const reason = String(formData.get("reason") ?? "").trim() || null
  if (!userId) return

  const affected = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE
    `
    if (locked.length === 0) return null

    const reviews = await tx.review.findMany({
      where: { userId, status: "APPROVED" },
      select: {
        beachId: true,
        beach: { select: { slug: true } },
        accommodationId: true,
        accommodation: { select: { slug: true } },
      },
    })

    await tx.user.update({
      where: { id: userId },
      data: {
        reviewBlockedAt: new Date(),
        reviewBlockedReason: reason,
        reviewBlockedBy: admin.id,
      },
    })
    await tx.review.updateMany({
      where: { userId },
      data: {
        status: "REJECTED",
        flagged: false,
        moderatedBy: admin.id,
        moderatedAt: new Date(),
      },
    })

    const beachIds = [
      ...new Set(
        reviews.map((r) => r.beachId).filter((id): id is string => Boolean(id))
      ),
    ].sort()
    const accommodationIds = [
      ...new Set(
        reviews
          .map((r) => r.accommodationId)
          .filter((id): id is string => Boolean(id))
      ),
    ].sort()

    for (const beachId of beachIds) {
      await tx.$queryRaw`SELECT id FROM "Beach" WHERE id = ${beachId} FOR UPDATE`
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
    for (const accommodationId of accommodationIds) {
      await tx.$queryRaw`SELECT id FROM "Accommodation" WHERE id = ${accommodationId} FOR UPDATE`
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

    return {
      beachSlugs: [
        ...new Set(
          reviews
            .map((r) => r.beach?.slug)
            .filter((slug): slug is string => Boolean(slug))
        ),
      ],
      accommodationSlugs: [
        ...new Set(
          reviews
            .map((r) => r.accommodation?.slug)
            .filter((slug): slug is string => Boolean(slug))
        ),
      ],
    }
  })
  if (!affected) return

  revalidatePath("/admin/users")
  revalidatePath("/admin/reviews")
  revalidatePath("/beaches")
  revalidatePath("/accommodations")
  revalidatePath("/")
  for (const slug of affected.beachSlugs) revalidatePath(`/beaches/${slug}`)
  for (const slug of affected.accommodationSlugs)
    revalidatePath(`/accommodations/${slug}`)
}

async function unblockReviewer(formData: FormData) {
  "use server"
  await requireAdmin()
  const userId = String(formData.get("userId") ?? "")
  if (!userId) return
  await prisma.user.update({
    where: { id: userId },
    data: {
      reviewBlockedAt: null,
      reviewBlockedReason: null,
      reviewBlockedBy: null,
    },
  })
  revalidatePath("/admin/users")
  revalidatePath("/admin/reviews")
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q: rawQ } = await searchParams
  const parsed = searchParamsSchema.safeParse({ q: rawQ })
  const q = parsed.success ? parsed.data.q : undefined
  const users = await prisma.user.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        }
      : undefined,
    include: {
      reviews: { select: { status: true, flagged: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#1C2A28]">
          Reviewers
        </h1>
        <p className="mt-1 text-xs text-[#5A6B68]">
          Blocking a reviewer rejects all of their existing reviews and prevents
          them from submitting new ones.
        </p>
        <form
          method="GET"
          className="mt-4 grid gap-2 sm:flex sm:flex-wrap sm:items-center"
        >
          <Input
            name="q"
            defaultValue={q ?? ""}
            placeholder="Search name or email..."
            className="w-full bg-white sm:w-auto sm:max-w-sm sm:flex-1"
          />
          <Button type="submit" variant="outline" className="w-full sm:w-auto">
            <Search className="h-3.5 w-3.5" aria-hidden />
            Search
          </Button>
          {q ? (
            <a
              href="/admin/users"
              className="hover:bg-muted inline-flex h-8 w-full items-center justify-center rounded-md border px-2.5 text-xs sm:w-auto"
            >
              Clear
            </a>
          ) : null}
        </form>
      </div>

      <div className="space-y-3">
        {users.length === 0 ? (
          <p className="rounded-xl border border-dashed bg-white p-8 text-center text-xs text-[#5A6B68]">
            No users found.
          </p>
        ) : null}
        {users.map((user) => {
          const approvedCount = user.reviews.filter(
            (review) => review.status === "APPROVED"
          ).length
          const flaggedCount = user.reviews.filter(
            (review) => review.flagged
          ).length
          const blocked = Boolean(user.reviewBlockedAt)
          return (
            <div
              key={user.id}
              className={`rounded-2xl border bg-white p-5 shadow-sm ${
                blocked ? "border-rose-200" : "border-[#1C2A28]/10"
              }`}
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1C2A28]/5 text-[#1C2A28]">
                      <UserRound className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#1C2A28]">
                        {user.name || "Unnamed user"}
                        {user.role === "ADMIN" ? (
                          <span className="ml-2 rounded bg-[#1C2A28] px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-white uppercase">
                            Admin
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-[#5A6B68]">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#1C2A28]/10 bg-[#FAF8F5] px-2.5 py-0.5 text-[10px] font-bold text-[#1C2A28]">
                      <Star className="h-3 w-3" aria-hidden />
                      {approvedCount} live review
                      {approvedCount === 1 ? "" : "s"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#1C2A28]/10 bg-[#FAF8F5] px-2.5 py-0.5 text-[10px] font-bold text-[#5A6B68]">
                      {user.reviews.length} total
                    </span>
                    {flaggedCount > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                        <Flag className="h-3 w-3" aria-hidden />
                        {flaggedCount} flagged
                      </span>
                    ) : null}
                    {blocked ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-rose-800">
                        <Ban className="h-3 w-3" aria-hidden />
                        Blocked from reviewing
                      </span>
                    ) : null}
                  </div>
                  {blocked ? (
                    <p className="rounded-lg bg-rose-50/70 px-2.5 py-1.5 text-[11px] text-rose-900">
                      Blocked{" "}
                      {user.reviewBlockedAt
                        ? user.reviewBlockedAt.toISOString().slice(0, 10)
                        : ""}
                      {user.reviewBlockedReason
                        ? ` — ${user.reviewBlockedReason}`
                        : ""}
                    </p>
                  ) : null}
                </div>

                <div className="shrink-0">
                  {blocked ? (
                    <form action={unblockReviewer}>
                      <input type="hidden" name="userId" value={user.id} />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-white px-3.5 py-1.5 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-50"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                        Unblock
                      </button>
                    </form>
                  ) : (
                    <form
                      action={blockReviewer}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input type="hidden" name="userId" value={user.id} />
                      <Input
                        name="reason"
                        placeholder="Reason (optional)"
                        className="h-8 w-44 bg-white text-xs"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-rose-700"
                      >
                        <Ban className="h-3.5 w-3.5" aria-hidden />
                        Block
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
