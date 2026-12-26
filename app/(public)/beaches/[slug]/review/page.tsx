import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { ReviewForm } from "@/components/reviews/ReviewForm"

export default async function BeachReviewPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const beach = await prisma.beach.findUnique({
    where: { slug },
    include: { images: { take: 1, orderBy: { sortOrder: "asc" } } },
  })
  if (!beach) notFound()
  const session = await auth()
  const userId = (session?.user as unknown as { id?: string })?.id
  const reviewer = userId
    ? await prisma.user.findUnique({
        where: { id: userId },
        select: { reviewBlockedAt: true },
      })
    : null

  const primaryImage =
    beach.images[0]?.url ||
    "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80"
  const backHref = `/beaches/${beach.slug}#reviews`

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-8">
      <Link
        href={backHref}
        className="mb-6 inline-flex items-center gap-1 text-xs font-semibold text-[#5A6B68] hover:text-[#2D6A4F]"
      >
        ← Back to {beach.name}
      </Link>
      <div className="rounded-3xl border border-[#1C2A28]/10 bg-white p-6 shadow-sm sm:p-10">
        <ReviewForm
          beachId={beach.id}
          targetName={beach.name}
          targetLocation={beach.location}
          targetImage={primaryImage}
          redirectTo={backHref}
          blocked={Boolean(reviewer?.reviewBlockedAt)}
        />
      </div>
    </section>
  )
}
