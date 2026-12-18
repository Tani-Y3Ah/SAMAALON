import Link from "next/link"
import { FavoriteButton } from "@/components/favorites/FavoriteButton"
import { ImageCarousel } from "@/components/ui/ImageCarousel"
import { StarDots } from "@/components/ui/StarDots"
import { BEACH_FALLBACK_IMAGE, galleryImages } from "@/lib/images"
import { ratingSummary } from "@/lib/rating"

export type BeachCardData = {
  id: string
  name: string
  slug: string
  location: string
  entranceFee: unknown
  images?: { url: string }[]
  reviews?: { rating: number }[]
}

export function BeachCard({
  beach,
  favorited = false,
}: {
  beach: BeachCardData
  favorited?: boolean
}) {
  const rating = ratingSummary((beach.reviews ?? []).map((r) => r.rating))
  const images = galleryImages(
    (beach.images ?? []).map((i) => i.url),
    BEACH_FALLBACK_IMAGE
  )
  const href = `/beaches/${beach.slug}`

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#1C2A28]/10 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative">
        <ImageCarousel images={images} alt={beach.name} href={href} />
        <div className="absolute top-3 right-3 z-20">
          <FavoriteButton
            variant="heart"
            beachId={beach.id}
            initialFavorited={favorited}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-serif text-lg font-bold text-[#1C2A28]">
          <Link
            href={href}
            className="transition-colors group-hover:text-[#2D6A4F]"
          >
            {beach.name}
          </Link>
        </h3>

        <div className="mt-2 flex items-center gap-2 text-xs text-[#1C2A28]">
          {rating ? (
            <>
              <span className="font-bold">{rating.average.toFixed(1)}</span>
              <StarDots rating={rating.average} size="sm" />
              <span className="text-[#5A6B68]">({rating.count})</span>
            </>
          ) : (
            <span className="text-[#5A6B68]">No reviews yet</span>
          )}
        </div>

        <p className="mt-1.5 text-[11px] font-semibold tracking-wide text-[#5A6B68] uppercase">
          {beach.location}
          {beach.entranceFee
            ? ` · ₱${String(beach.entranceFee)} entrance`
            : ""}
        </p>
      </div>
    </article>
  )
}
