import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/adminAuth"
import { searchParamsSchema } from "@/lib/validations/search"
import { Button } from "@/components/ui/button"
import { AdminSearchAutocomplete } from "@/components/admin/AdminSearchAutocomplete"
import {
  Check,
  CheckCircle2,
  Clock,
  Flag,
  Search,
  Star,
  Trash2,
  X,
  XCircle,
} from "lucide-react"

async function updateReviewStatus(formData: FormData) {
  "use server"
  const admin = await requireAdmin()
  const id = String(formData.get("id") ?? "")
  const status = String(formData.get("status") ?? "")
  if (!id || !["APPROVED", "REJECTED"].includes(status)) return

  const review = await prisma.review.findUnique({
    where: { id },
    include: {
      beach: { select: { slug: true } },
      accommodation: { select: { slug: true } },
    },
  })
  if (!review) return

  await prisma.$transaction(async (tx) => {
    await tx.review.update({
      where: { id },
      data: {
        status: status as "APPROVED" | "REJECTED",
        flagged: false,
        moderatedBy: admin.id,
        moderatedAt: new Date(),
      },
    })

    if (review.beachId) {
      const agg = await tx.review.aggregate({
        where: { beachId: review.beachId, status: "APPROVED" },
        _avg: { rating: true },
        _count: { rating: true },
      })
      await tx.beach.update({
        where: { id: review.beachId },
        data: {
          avgRating: agg._avg.rating ?? (null as never),
          reviewCount: agg._count.rating,
        },
      })
    }
    if (review.accommodationId) {
      const agg = await tx.review.aggregate({
        where: { accommodationId: review.accommodationId, status: "APPROVED" },
        _avg: { rating: true },
        _count: { rating: true },
      })
      await tx.accommodation.update({
        where: { id: review.accommodationId },
        data: {
          avgRating: agg._avg.rating ?? (null as never),
          reviewCount: agg._count.rating,
        },
      })
    }
  })

  revalidatePath("/admin/reviews")
  if (review.beach?.slug) revalidatePath(`/beaches/${review.beach.slug}`)
  if (review.accommodation?.slug)
    revalidatePath(`/accommodations/${review.accommodation.slug}`)
  revalidatePath("/beaches")
  revalidatePath("/accommodations")
  revalidatePath("/")
}

async function deleteReview(formData: FormData) {
  "use server"
  await requireAdmin()
  const id = String(formData.get("id") ?? "")
  if (!id) return
  const review = await prisma.review.findUnique({
    where: { id },
    include: {
      beach: { select: { slug: true } },
      accommodation: { select: { slug: true } },
    },
  })
  if (!review) return
  await prisma.$transaction(async (tx) => {
    await tx.review.delete({ where: { id } })
    if (review.beachId) {
      const agg = await tx.review.aggregate({
        where: { beachId: review.beachId, status: "APPROVED" },
        _avg: { rating: true },
        _count: { rating: true },
      })
      await tx.beach.update({
        where: { id: review.beachId },
        data: {
          avgRating: agg._avg.rating ?? (null as never),
          reviewCount: agg._count.rating,
        },
      })
    }
    if (review.accommodationId) {
      const agg = await tx.review.aggregate({
        where: { accommodationId: review.accommodationId, status: "APPROVED" },
        _avg: { rating: true },
        _count: { rating: true },
      })
      await tx.accommodation.update({
        where: { id: review.accommodationId },
        data: {
          avgRating: agg._avg.rating ?? (null as never),
          reviewCount: agg._count.rating,
        },
      })
    }
  })
  revalidatePath("/admin/reviews")
  if (review.beach?.slug) revalidatePath(`/beaches/${review.beach.slug}`)
  if (review.accommodation?.slug)
    revalidatePath(`/accommodations/${review.accommodation.slug}`)
  revalidatePath("/beaches")
  revalidatePath("/accommodations")
  revalidatePath("/")
}

const FILTERS = [
  { key: "", label: "All" },
  { key: "FLAGGED", label: "Flagged" },
  { key: "APPROVED", label: "Approved" },
  { key: "REJECTED", label: "Rejected" },
  { key: "PENDING", label: "Pending" },
] as const

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>
}) {
  const { status, q: rawQ } = await searchParams
  const parsed = searchParamsSchema.safeParse({ q: rawQ })
  const q = parsed.success ? parsed.data.q : undefined
  const statusWhere =
    status === "FLAGGED"
      ? { flagged: true }
      : status && ["PENDING", "APPROVED", "REJECTED"].includes(status)
        ? { status: status as "PENDING" | "APPROVED" | "REJECTED" }
        : {}
  const where = q
    ? {
        AND: [
          statusWhere,
          {
            OR: [
              { comment: { contains: q, mode: "insensitive" as const } },
              { user: { name: { contains: q, mode: "insensitive" as const } } },
              {
                user: { email: { contains: q, mode: "insensitive" as const } },
              },
              {
                beach: { name: { contains: q, mode: "insensitive" as const } },
              },
              {
                accommodation: {
                  name: { contains: q, mode: "insensitive" as const },
                },
              },
            ],
          },
        ],
      }
    : statusWhere
  const [reviews, flaggedCount] = await Promise.all([
    prisma.review.findMany({
      where: where as never,
      include: { user: true, beach: true, accommodation: true },
      orderBy: [{ flagged: "desc" }, { createdAt: "desc" }],
      take: 50,
    }),
    prisma.review.count({ where: { flagged: true } }),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#1C2A28]">
          Review Management
        </h1>
        <p className="mt-1 text-xs text-[#5A6B68]">
          Reviews publish immediately. Reviews containing flagged words stay
          live until an administrator rejects or clears them.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          {FILTERS.map((filter) => {
            const active =
              filter.key === ""
                ? !status || !FILTERS.some((f) => f.key === status)
                : status === filter.key
            const href = filter.key
              ? `/admin/reviews?status=${filter.key}`
              : "/admin/reviews"
            return (
              <a
                key={filter.key || "all"}
                href={href}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold transition-colors ${
                  active
                    ? filter.key === "FLAGGED"
                      ? "border-amber-600 bg-amber-600 text-white"
                      : "border-[#1C2A28] bg-[#1C2A28] text-white"
                    : "border-[#1C2A28]/15 bg-white text-[#1C2A28] hover:bg-[#1C2A28]/5"
                }`}
              >
                {filter.key === "FLAGGED" ? (
                  <Flag className="h-3 w-3" aria-hidden />
                ) : null}
                {filter.label}
                {filter.key === "FLAGGED" ? ` (${flaggedCount})` : ""}
              </a>
            )
          })}
        </div>
        <form
          method="GET"
          className="mt-3 grid gap-2 sm:flex sm:flex-wrap sm:items-center"
        >
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <AdminSearchAutocomplete
            name="q"
            defaultValue={q ?? ""}
            placeholder="Search reviewer name/email, comment, beach/accommodation..."
            entity="reviews"
          />
          <Button type="submit" variant="outline" className="w-full sm:w-auto">
            <Search className="h-3.5 w-3.5" aria-hidden />
            Search
          </Button>
          <a
            href={status ? `/admin/reviews?status=${status}` : "/admin/reviews"}
            className="hover:bg-muted inline-flex h-8 w-full items-center justify-center rounded-md border px-2.5 text-xs sm:w-auto"
          >
            Clear
          </a>
        </form>
        {q ? (
          <p className="text-muted-foreground mt-2 text-xs">
            Showing {reviews.length} result{reviews.length === 1 ? "" : "s"} for
            &ldquo;{q}&rdquo;{status ? ` in ${status.toLowerCase()}` : ""}
          </p>
        ) : null}
      </div>

      <div className="space-y-4">
        {reviews.length === 0 ? (
          <p className="rounded-xl border border-dashed bg-white p-8 text-center text-xs text-[#5A6B68]">
            No reviews found.
          </p>
        ) : null}

        {reviews.map((r) => {
          const targetName =
            r.beach?.name || r.accommodation?.name || "Unspecified"
          return (
            <div
              key={r.id}
              className={`rounded-2xl border bg-white p-5 shadow-sm ${
                r.flagged
                  ? "border-amber-300 ring-1 ring-amber-200"
                  : "border-[#1C2A28]/10"
              }`}
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-500">
                      <Star className="h-4 w-4 fill-current" aria-hidden />
                      {r.rating} / 5
                    </span>
                    <span className="text-xs font-bold text-[#1C2A28]">
                      {r.user.name || r.user.email}
                    </span>
                    <span className="text-xs text-[#5A6B68]">
                      for{" "}
                      <strong className="text-[#2D6A4F]">{targetName}</strong>
                    </span>
                  </div>
                  {r.title ? (
                    <p className="text-sm font-bold text-[#1C2A28]">
                      {r.title}
                    </p>
                  ) : null}
                  <p className="text-xs leading-relaxed whitespace-pre-line text-[#5A6B68]">
                    {r.comment}
                  </p>
                  {r.photos.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {r.photos.map((url, i) => (
                        <a
                          key={`${url}-${i}`}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <img
                            src={url}
                            alt={`Review photo ${i + 1}`}
                            className="h-12 w-12 rounded object-cover"
                          />
                        </a>
                      ))}
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {r.status === "PENDING" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                        <Clock className="h-3 w-3" aria-hidden />
                        Pending
                      </span>
                    ) : null}
                    {r.status === "APPROVED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" aria-hidden />
                        Approved &amp; Live
                      </span>
                    ) : null}
                    {r.status === "REJECTED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-800">
                        <XCircle className="h-3 w-3" aria-hidden />
                        Rejected
                      </span>
                    ) : null}
                    {r.flagged ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                        <Flag className="h-3 w-3" aria-hidden />
                        Flagged for review
                      </span>
                    ) : null}
                    {r.user.reviewBlockedAt ? (
                      <a
                        href={`/admin/users?q=${encodeURIComponent(r.user.email)}`}
                        className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-rose-800 hover:bg-rose-100"
                      >
                        Reviewer blocked
                      </a>
                    ) : null}
                  </div>
                  {r.flaggedWords.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-amber-50/70 px-2.5 py-2">
                      <span className="text-[10px] font-bold tracking-wide text-amber-900 uppercase">
                        Detected words
                      </span>
                      {r.flaggedWords.map((word) => (
                        <span
                          key={word}
                          className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-amber-900 ring-1 ring-amber-200"
                        >
                          {word}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {r.status !== "APPROVED" || r.flagged ? (
                    <form action={updateReviewStatus}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="status" value="APPROVED" />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#2D6A4F] px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1C2A28]"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden />
                        {r.flagged ? "Clear flag" : "Approve"}
                      </button>
                    </form>
                  ) : null}

                  {r.status !== "REJECTED" ? (
                    <form action={updateReviewStatus}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="status" value="REJECTED" />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-full bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-amber-700"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden />
                        Reject
                      </button>
                    </form>
                  ) : null}

                  <form action={deleteReview}>
                    <input type="hidden" name="id" value={r.id} />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
