import type { ModerationStatus } from "@prisma/client"
import { StarDots } from "@/components/ui/StarDots"
import { TRAVEL_TYPE_LABELS } from "@/lib/validations/review"

type TravelType = keyof typeof TRAVEL_TYPE_LABELS

export type ReviewWithUser = {
  id: string
  rating: number
  targetName?: string
  status?: ModerationStatus
  title: string
  comment: string
  visitedAt: Date | string | null
  travelType: string | null
  photos: string[]
  createdAt: Date | string
  user: { name: string | null; email: string; image: string | null }
}

function formatMonthYear(value: Date | string | null) {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
}

export function ReviewCard({ review }: { review: ReviewWithUser }) {
  const name = review.user.name || review.user.email
  const initial = (review.user.name || review.user.email || "?")
    .charAt(0)
    .toUpperCase()
  const visited = formatMonthYear(review.visitedAt)
  const travelLabel = review.travelType
    ? TRAVEL_TYPE_LABELS[review.travelType as TravelType]
    : null
  const meta = [visited, travelLabel].filter(Boolean).join(" • ")

  return (
    <article className="rounded-2xl border border-[#1C2A28]/10 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3">
        {review.user.image ? (
          <img
            src={review.user.image}
            alt={name}
            referrerPolicy="no-referrer"
            className="h-10 w-10 rounded-full object-cover"
          />
        ) : (
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2D6A4F]/10 text-sm font-bold text-[#2D6A4F]">
            {initial}
          </span>
        )}
        <div>
          <p className="text-xs font-bold text-[#1C2A28]">{name}</p>
          {visited ? (
            <p className="text-[10px] text-[#5A6B68]">Visited {visited}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-4">
        {review.targetName && (
          <p className="mb-1 text-sm font-semibold text-[#1C2A28]">
            {review.targetName}
          </p>
        )}
        {review.status && (
          <span className="mb-2 inline-block rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 capitalize">
            {review.status.toLowerCase()}
          </span>
        )}
        <StarDots rating={review.rating} />
        {review.title ? (
          <h3 className="mt-2 text-sm font-bold text-[#1C2A28]">
            {review.title}
          </h3>
        ) : null}
        {meta ? <p className="mt-0.5 text-xs text-[#5A6B68]">{meta}</p> : null}
        <p className="mt-2 text-xs leading-relaxed whitespace-pre-line text-[#5A6B68]">
          {review.comment}
        </p>
        {review.photos.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {review.photos.map((url, i) => (
              <a
                key={`${url}-${i}`}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  src={url}
                  alt={`Photo ${i + 1} from ${name}`}
                  className="h-24 w-24 rounded-lg object-cover"
                />
              </a>
            ))}
          </div>
        ) : null}
        <p className="mt-3 text-[10px] text-[#5A6B68]/70">
          Written on{" "}
          {new Date(review.createdAt).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC",
          })}
        </p>
      </div>
    </article>
  )
}
