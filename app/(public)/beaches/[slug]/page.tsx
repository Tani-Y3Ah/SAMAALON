import type { ReactNode } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getFavoriteIds } from "@/lib/favorites"
import { BEACH_FALLBACK_IMAGE, galleryImages } from "@/lib/images"
import { ratingSummary } from "@/lib/rating"
import { FavoriteButton } from "@/components/favorites/FavoriteButton"
import { ReviewsHeader } from "@/components/reviews/ReviewsHeader"
import { ReviewCard } from "@/components/reviews/ReviewCard"
import { RatingSummary } from "@/components/reviews/RatingSummary"
import { TravelerPhotos } from "@/components/reviews/TravelerPhotos"
import { AccommodationCard } from "@/components/accommodations/AccommodationCard"
import { PhotoGallery } from "@/components/ui/PhotoGallery"
import { Leaf, MapPin } from "lucide-react"
import { StarDots } from "@/components/ui/StarDots"

function renderInlineBold(line: string): ReactNode[] {
  const parts: ReactNode[] = []
  let cursor = 0

  while (cursor < line.length) {
    const open = line.indexOf("**", cursor)
    const close = open === -1 ? -1 : line.indexOf("**", open + 2)
    if (close === -1) {
      parts.push(line.slice(cursor))
      break
    }
    if (open > cursor) parts.push(line.slice(cursor, open))
    parts.push(
      <strong key={parts.length}>{line.slice(open + 2, close)}</strong>
    )
    cursor = close + 2
  }

  return parts
}

function BeachDescription({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  let listItems: string[] = []

  const flushList = () => {
    if (listItems.length === 0) return
    blocks.push(
      <ul key={`list-${blocks.length}`} className="list-disc space-y-1 pl-5">
        {listItems.map((item, index) => (
          <li key={index}>{renderInlineBold(item)}</li>
        ))}
      </ul>
    )
    listItems = []
  }

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (trimmed.startsWith("- ")) {
      listItems.push(trimmed.slice(2))
    } else {
      flushList()
      if (trimmed) {
        blocks.push(
          <p key={`p-${blocks.length}`}>{renderInlineBold(trimmed)}</p>
        )
      }
    }
  }
  flushList()

  return (
    <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#5A6B68] sm:text-base">
      {blocks}
    </div>
  )
}

export default async function BeachDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const beach = await prisma.beach.findUnique({
    where: { slug },
    include: {
      accommodations: {
        include: {
          images: { orderBy: { sortOrder: "asc" } },
          reviews: { where: { status: "APPROVED" }, select: { rating: true } },
        },
      },
      images: { orderBy: { sortOrder: "asc" } },
      amenities: { include: { amenity: true } },
    },
  })
  if (!beach) notFound()

  // Show approved reviews publicly
  const [reviews, favoriteIds] = await Promise.all([
    prisma.review.findMany({
      where: { beachId: beach.id, status: "APPROVED" },
      include: { user: true },
      orderBy: { createdAt: "desc" },
    }),
    getFavoriteIds(),
  ])
  const travelerPhotos = reviews.flatMap((r) => r.photos)
  const rating = ratingSummary(reviews.map((r) => r.rating))
  const gallery = galleryImages(
    beach.images.map((i) => i.url),
    BEACH_FALLBACK_IMAGE
  )

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5]">
      {/* 1. Header & Photo Gallery */}
      <section className="border-b border-[#1C2A28]/10 bg-white">
        <div className="mx-auto w-full max-w-7xl px-4 pt-8 pb-6 sm:px-8">
          <Link
            href="/beaches"
            className="mb-4 inline-flex items-center gap-1 text-xs font-semibold text-[#5A6B68] hover:text-[#2D6A4F]"
          >
            ← Back to Beaches & Coves
          </Link>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="block text-xs font-bold tracking-widest text-[#E07A5F] uppercase">
                {beach.location}
              </span>
              <h1 className="mt-1 font-serif text-3xl font-bold text-[#1C2A28] sm:text-5xl">
                {beach.name}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                {rating ? (
                  <span className="flex items-center gap-2 text-[#1C2A28]">
                    <span className="font-bold">
                      {rating.average.toFixed(1)}
                    </span>
                    <StarDots rating={rating.average} size="sm" />
                    <a
                      href="#reviews"
                      className="font-semibold text-[#5A6B68] underline-offset-4 hover:underline"
                    >
                      ({rating.count}{" "}
                      {rating.count === 1 ? "review" : "reviews"})
                    </a>
                  </span>
                ) : null}
                {beach.entranceFee ? (
                  <span className="rounded-full border border-[#1C2A28]/10 bg-[#FAF8F5] px-3.5 py-1.5 font-semibold text-[#1C2A28]">
                    ₱{String(beach.entranceFee)} Entrance Fee
                  </span>
                ) : null}
                {beach.googleMapsUrl ? (
                  <a
                    href={beach.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1C2A28] px-3.5 py-1.5 font-bold text-white transition-colors hover:bg-[#2D6A4F]"
                  >
                    <MapPin className="h-3.5 w-3.5" aria-hidden />
                    Open in Google Maps
                  </a>
                ) : null}
              </div>
            </div>
            <FavoriteButton
              beachId={beach.id}
              initialFavorited={favoriteIds.beachIds.has(beach.id)}
            />
          </div>
        </div>

        <div className="mx-auto w-full max-w-7xl px-4 pb-8 sm:px-8">
          <PhotoGallery images={gallery} alt={beach.name} />
        </div>
      </section>

      {/* 2. Overview & Quick Information */}
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-3">
          {/* Main Editorial Description */}
          <div className="space-y-8 lg:col-span-2">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#1C2A28]">
                About {beach.name}
              </h2>
              <BeachDescription text={beach.description} />
            </div>

            {/* Amenities Grid */}
            {beach.amenities.length > 0 && (
              <div>
                <h3 className="font-serif text-lg font-bold text-[#1C2A28]">
                  Beach Amenities
                </h3>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {beach.amenities.map((ba) => (
                    <span
                      key={ba.amenityId}
                      className="flex items-center gap-1.5 rounded-full border border-[#1C2A28]/10 bg-white px-4 py-2 text-xs font-semibold text-[#1C2A28] shadow-sm"
                    >
                      <Leaf
                        className="h-3.5 w-3.5 text-[#2D6A4F]"
                        aria-hidden
                      />
                      {ba.amenity.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Side Info Box */}
          <div className="h-fit space-y-6 rounded-2xl border border-[#1C2A28]/10 bg-white p-6 shadow-sm">
            <h3 className="font-serif text-lg font-bold text-[#1C2A28]">
              Visitor Info
            </h3>

            <div className="space-y-4 text-xs">
              <div>
                <span className="block text-[10px] font-semibold tracking-wider text-[#5A6B68] uppercase">
                  District & Location
                </span>
                <span className="mt-0.5 block font-bold text-[#1C2A28]">
                  {beach.location}
                </span>
              </div>

              {beach.openingHours && (
                <div>
                  <span className="block text-[10px] font-semibold tracking-wider text-[#5A6B68] uppercase">
                    Opening Hours
                  </span>
                  <span className="mt-0.5 block font-bold text-[#1C2A28]">
                    {beach.openingHours}
                  </span>
                </div>
              )}

              {beach.contactInfo && (
                <div>
                  <span className="block text-[10px] font-semibold tracking-wider text-[#5A6B68] uppercase">
                    Contact Details
                  </span>
                  <span className="mt-0.5 block font-bold text-[#1C2A28]">
                    {beach.contactInfo}
                  </span>
                </div>
              )}

              {beach.latitude && beach.longitude && (
                <div>
                  <span className="block text-[10px] font-semibold tracking-wider text-[#5A6B68] uppercase">
                    GPS Coordinates
                  </span>
                  <span className="mt-0.5 block font-bold text-[#1C2A28]">
                    {String(beach.latitude)}, {String(beach.longitude)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Accommodations at this Beach */}
      <section className="border-y border-[#1C2A28]/10 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <h2 className="font-serif text-2xl font-bold text-[#1C2A28] sm:text-3xl">
            Where to Stay at {beach.name}
          </h2>
          <p className="mt-1 text-xs text-[#5A6B68]">
            Resorts and accommodations located directly on or adjacent to this
            beach.
          </p>

          {beach.accommodations.length === 0 ? (
            <p className="mt-6 text-xs text-[#5A6B68]">
              No accommodations listed specifically for this beach yet.
            </p>
          ) : (
            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {beach.accommodations.map((a) => (
                <AccommodationCard
                  key={a.id}
                  accommodation={a}
                  beachName={beach.name}
                  favorited={favoriteIds.accommodationIds.has(a.id)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. Guest Reviews Section */}
      <section
        id="reviews"
        className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 py-16 sm:px-8"
      >
        <ReviewsHeader
          count={reviews.length}
          writeHref={`/beaches/${beach.slug}/review`}
        />

        <div className="mt-8 space-y-8">
          <RatingSummary ratings={reviews.map((r) => r.rating)} />
          <TravelerPhotos
            photos={travelerPhotos}
            reviewHref={`/beaches/${beach.slug}/review`}
          />
        </div>

        <div id="reviews-list" className="mt-8 scroll-mt-24">
          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#1C2A28]/20 bg-white p-8 text-center text-xs text-[#5A6B68]">
              Be the first visitor to submit a review for {beach.name}!
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {reviews.map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
