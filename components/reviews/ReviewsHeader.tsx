import Link from "next/link"
import { Pencil } from "lucide-react"

export function ReviewsHeader({
  count,
  writeHref,
}: {
  count: number
  writeHref: string
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h2 className="font-serif text-2xl font-bold text-[#1C2A28] sm:text-3xl">
        Reviews
      </h2>
      <div className="flex items-center gap-5">
        <a
          href="#reviews-list"
          className="text-xs font-semibold text-[#1C2A28] underline underline-offset-4 hover:text-[#2D6A4F]"
        >
          All reviews ({count})
        </a>
        <Link
          href={writeHref}
          className="inline-flex items-center gap-2 rounded-full bg-[#123B2A] px-6 py-3 text-xs font-bold text-white transition-colors hover:bg-[#2D6A4F]"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Write a review
        </Link>
      </div>
    </div>
  )
}
