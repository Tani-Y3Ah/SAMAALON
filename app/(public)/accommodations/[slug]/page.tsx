import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getFavoriteIds } from "@/lib/favorites"
import { ACCOMMODATION_FALLBACK_IMAGE, galleryImages } from "@/lib/images"
import { ratingSummary } from "@/lib/rating"
import { FavoriteButton } from "@/components/favorites/FavoriteButton"
import { ReviewsHeader } from "@/components/reviews/ReviewsHeader"
import { ReviewCard } from "@/components/reviews/ReviewCard"
import { RatingSummary } from "@/components/reviews/RatingSummary"
import { TravelerPhotos } from "@/components/reviews/TravelerPhotos"
import { BookNowButton } from "@/components/booking/BookNowButton"
import { ImageCarousel } from "@/components/ui/ImageCarousel"
import { PhotoGallery } from "@/components/ui/PhotoGallery"
import { Leaf, Sparkles } from "lucide-react"
import { StarDots } from "@/components/ui/StarDots"

export default async function AccommodationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const acc = await prisma.accommodation.findUnique({
    where: { slug },
    include: {
      beach: true,
      roomTypes: {
        include: { images: { orderBy: { sortOrder: "asc" } } },
      },
      images: { orderBy: { sortOrder: "asc" } },
      amenities: { include: { amenity: true } },
    },
  })
  if (!acc) notFound()

  // Show approved reviews publicly
  const [reviews, favoriteIds] = await Promise.all([
    prisma.review.findMany({
      where: { accommodationId: acc.id, status: "APPROVED" },
      include: { user: true },
      orderBy: { createdAt: "desc" },
    }),
    getFavoriteIds(),
  ])
  const travelerPhotos = reviews.flatMap((r) => r.photos)
  const rating = ratingSummary(reviews.map((r) => r.rating))
  const gallery = galleryImages(
    acc.images.map((i) => i.url),
    ACCOMMODATION_FALLBACK_IMAGE
  )

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5]">
      {/* Header & Photo Gallery */}
      <section className="border-b border-[#1C2A28]/10 bg-white">
        <div className="mx-auto w-full max-w-7xl px-4 pt-8 pb-6 sm:px-8">
          <Link
            href={`/beaches/${acc.beach.slug}`}
            className="mb-4 inline-flex items-center gap-1 text-xs font-semibold text-[#5A6B68] hover:text-[#2D6A4F]"
          >
            ← Located at {acc.beach.name}
          </Link>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="block text-xs font-bold tracking-widest text-[#E07A5F] uppercase">
                {acc.beach.location}
              </span>
              <h1 className="mt-1 font-serif text-3xl font-bold text-[#1C2A28] sm:text-5xl">
                {acc.name}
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
                {acc.priceRange && (
                  <span className="rounded-full bg-[#2D6A4F] px-4 py-1.5 font-bold text-white shadow-sm">
                    {acc.priceRange}
                  </span>
                )}
                {acc.maxGuests && (
                  <span className="rounded-full border border-[#1C2A28]/10 bg-[#FAF8F5] px-3.5 py-1.5 font-semibold text-[#1C2A28]">
                    Up to {acc.maxGuests} Guests
                  </span>
                )}
              </div>
            </div>
            <FavoriteButton
              accommodationId={acc.id}
              initialFavorited={favoriteIds.accommodationIds.has(acc.id)}
            />
          </div>
        </div>

        <div className="mx-auto w-full max-w-7xl px-4 pb-8 sm:px-8">
          <PhotoGallery images={gallery} alt={acc.name} />
        </div>
      </section>

      {/* Main Details & Booking Bar */}
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#1C2A28]">
                About {acc.name}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#5A6B68] sm:text-base">
                {acc.description}
              </p>
            </div>

            {/* Room Types */}
            <div>
              <h3 className="font-serif text-xl font-bold text-[#1C2A28]">
                Available Room Types
              </h3>
              {acc.roomTypes.length === 0 ? (
                <p className="mt-2 text-xs text-[#5A6B68]">
                  Contact resort via Facebook for current room rates.
                </p>
              ) : (
                <div className="mt-4 grid gap-6 sm:grid-cols-2">
                  {acc.roomTypes.map((r) => {
                    const roomImages = Array.from(
                      new Set([
                        ...r.images.map((img) => img.url),
                        ...(r.imageUrl ? [r.imageUrl] : []),
                      ])
                    )
                    return (
                      <div
                        key={r.id}
                        className="overflow-hidden rounded-2xl border border-[#1C2A28]/10 bg-white shadow-sm"
                      >
                        <ImageCarousel
                          images={
                            roomImages.length > 0 ? roomImages : [gallery[0]]
                          }
                          alt={r.name}
                          heightClass="h-44"
                          lightbox
                        />
                        <div className="p-6">
                          <h4 className="font-serif text-lg font-bold text-[#1C2A28]">
                            {r.name}
                          </h4>
                          <h5 className="mt-3 text-[10px] font-semibold tracking-wider text-[#5A6B68] uppercase">
                            About the room
                          </h5>
                          <p className="mt-1 text-xs leading-relaxed text-[#5A6B68]">
                            {r.description ||
                              "Air-conditioned guest room with resort access."}
                          </p>
                          <div className="mt-4 flex items-center justify-between border-t border-[#1C2A28]/10 pt-3 text-xs">
                            <span className="font-bold text-[#2D6A4F]">
                              ₱{String(r.price)} / night
                            </span>
                            {r.maxGuests && (
                              <span className="text-[#5A6B68]">
                                {r.maxGuests} Guests
                              </span>
                            )}
                          </div>
                          {r.amenities && (
                            <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-[#FAF8F5] p-2 text-[11px] text-[#5A6B68]/80">
                              <Sparkles
                                className="mt-0.5 h-3 w-3 shrink-0 text-[#2D6A4F]"
                                aria-hidden
                              />
                              {r.amenities}
                            </p>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Resort Amenities */}
            {acc.amenities.length > 0 && (
              <div>
                <h3 className="font-serif text-lg font-bold text-[#1C2A28]">
                  Resort Amenities
                </h3>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {acc.amenities.map((a) => (
                    <span
                      key={a.amenityId}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#1C2A28]/10 bg-white px-4 py-2 text-xs font-semibold text-[#1C2A28] shadow-sm"
                    >
                      <Leaf
                        className="h-3.5 w-3.5 text-[#2D6A4F]"
                        aria-hidden
                      />
                      {a.amenity.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Book Now Floating Card */}
          <div className="h-fit space-y-6 rounded-2xl border border-[#1C2A28]/10 bg-white p-6 shadow-md">
            <h3 className="font-serif text-lg font-bold text-[#1C2A28]">
              Reserve Your Stay
            </h3>
            <p className="text-xs leading-relaxed text-[#5A6B68]">
              Clicking <strong className="text-[#1C2A28]">Book Now</strong> will
              verify your Google login and redirect you directly to {acc.name}
              &apos;s official Facebook Messenger page to complete your booking.
            </p>

            <div className="space-y-3">
              <BookNowButton
                facebookUrl={acc.facebookUrl}
                accommodationName={acc.name}
                slug={acc.slug}
              />
            </div>

            <div className="space-y-3 border-t border-[#1C2A28]/10 pt-4 text-xs text-[#5A6B68]">
              {acc.checkInTime && (
                <div className="flex justify-between">
                  <span>Check-in Time:</span>
                  <span className="font-bold text-[#1C2A28]">
                    {acc.checkInTime}
                  </span>
                </div>
              )}
              {acc.checkOutTime && (
                <div className="flex justify-between">
                  <span>Check-out Time:</span>
                  <span className="font-bold text-[#1C2A28]">
                    {acc.checkOutTime}
                  </span>
                </div>
              )}
              {acc.contactInfo && (
                <div className="flex justify-between">
                  <span>Direct Contact:</span>
                  <span className="font-bold text-[#1C2A28]">
                    {acc.contactInfo}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Guest Reviews */}
      <section
        id="reviews"
        className="scroll-mt-24 border-t border-[#1C2A28]/10 bg-white py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <ReviewsHeader
            count={reviews.length}
            writeHref={`/accommodations/${acc.slug}/review`}
          />
          <div className="mt-8 space-y-8">
            <RatingSummary ratings={reviews.map((r) => r.rating)} />
            <TravelerPhotos
              photos={travelerPhotos}
              reviewHref={`/accommodations/${acc.slug}/review`}
            />
          </div>
          <div id="reviews-list" className="mt-8 scroll-mt-24">
            {reviews.length === 0 ? (
              <p className="text-xs text-[#5A6B68]">
                No reviews written yet for {acc.name}.
              </p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {reviews.map((r) => (
                  <ReviewCard key={r.id} review={r} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
