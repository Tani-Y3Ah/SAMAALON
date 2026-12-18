import Link from "next/link"
import { prisma } from "@/lib/prisma"
import { getFavoriteIds } from "@/lib/favorites"
import { ParallaxHero } from "@/components/scrolling/ParallaxHero"
import { BeachCard } from "@/components/beaches/BeachCard"
import { AccommodationCard } from "@/components/accommodations/AccommodationCard"

export default async function HomePage() {
  const [featuredBeaches, popularAccommodations, latestPosts, favoriteIds] =
    await Promise.all([
      prisma.beach.findMany({
        take: 6,
        include: {
          images: { orderBy: { sortOrder: "asc" } },
          reviews: { where: { status: "APPROVED" }, select: { rating: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.accommodation.findMany({
        take: 6,
        include: {
          beach: true,
          images: { orderBy: { sortOrder: "asc" } },
          reviews: { where: { status: "APPROVED" }, select: { rating: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.blogPost.findMany({
        where: { published: true },
        take: 3,
        orderBy: { publishedAt: "desc" },
      }),
      getFavoriteIds(),
    ])

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5]">
      {/* 1. Parallax Interactive Hero */}
      <ParallaxHero />

      {/* 3. Featured Beaches Section */}
      <section className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-8">
        <div className="mb-12 flex flex-col justify-between md:flex-row md:items-end">
          <div>
            <span className="text-xs font-bold tracking-widest text-[#2D6A4F] uppercase">
              Curated Destinations
            </span>
            <h2 className="mt-2 font-serif text-3xl font-bold text-[#1C2A28] sm:text-4xl">
              Featured Samal Beaches
            </h2>
          </div>
          <Link
            href="/beaches"
            className="mt-4 inline-flex items-center gap-2 text-xs font-bold tracking-widest text-[#2D6A4F] uppercase transition-colors hover:text-[#1C2A28] md:mt-0"
          >
            View All →
          </Link>
        </div>

        {featuredBeaches.length === 0 ? (
          <p className="text-sm text-[#5A6B68]">No beaches loaded yet.</p>
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {featuredBeaches.map((b) => (
              <BeachCard
                key={b.id}
                beach={b}
                favorited={favoriteIds.beachIds.has(b.id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. Popular Accommodations Section */}
      <section className="border-y border-[#1C2A28]/10 bg-white py-20">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-8">
          <div className="mb-12 flex flex-col justify-between md:flex-row md:items-end">
            <div>
              <span className="text-xs font-bold tracking-widest text-[#2D6A4F] uppercase">
                Where to Stay
              </span>
              <h2 className="mt-2 font-serif text-3xl font-bold text-[#1C2A28] sm:text-4xl">
                Popular Accommodations
              </h2>
            </div>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {popularAccommodations.map((a) => (
              <AccommodationCard
                key={a.id}
                accommodation={a}
                beachName={a.beach.name}
                favorited={favoriteIds.accommodationIds.has(a.id)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Editorial Travel Guides */}
      <section className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-8">
        <div className="mb-12 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold tracking-widest text-[#2D6A4F] uppercase">
              Travel Journal
            </span>
            <h2 className="mt-2 font-serif text-3xl font-bold text-[#1C2A28] sm:text-4xl">
              Essential Samal Guides
            </h2>
          </div>
          <Link
            href="/blog"
            className="text-xs font-bold tracking-widest text-[#2D6A4F] uppercase hover:text-[#1C2A28]"
          >
            View All Stories →
          </Link>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {latestPosts.map((p) => (
            <article
              key={p.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#1C2A28]/10 bg-white shadow-sm transition-all hover:shadow-md"
            >
              <div className="h-48 overflow-hidden bg-slate-100">
                <img
                  src={
                    p.featuredImage ||
                    "https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&w=800&q=80"
                  }
                  alt={p.title}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <h3 className="line-clamp-2 font-serif text-lg font-bold text-[#1C2A28]">
                    <Link
                      href={`/blog/${p.slug}`}
                      className="hover:text-[#2D6A4F]"
                    >
                      {p.title}
                    </Link>
                  </h3>
                  <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-[#5A6B68]">
                    {p.content}
                  </p>
                </div>
                <Link
                  href={`/blog/${p.slug}`}
                  className="mt-6 text-xs font-bold text-[#2D6A4F] hover:underline"
                >
                  Read Article →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 6. About Samal Editorial Callout */}
      <section className="relative overflow-hidden bg-[#1C2A28] py-20 text-white">
        <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-8">
          <span className="text-xs font-semibold tracking-[0.3em] text-[#E07A5F] uppercase">
            The Samal Island Experience
          </span>
          <h2 className="mt-4 font-serif text-3xl leading-tight font-bold sm:text-5xl">
            Pristine Coves, Rich Culture, & Warm Island Hospitality
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed font-light text-white/80 sm:text-base">
            Just minutes across the Davao Gulf, Samal offers white sand beaches,
            marine sanctuaries, cliff diving, and lush coconut palm groves.
          </p>
          <Link
            href="/about"
            className="mt-8 inline-block rounded-full bg-[#E07A5F] px-8 py-3.5 text-xs font-bold tracking-widest text-white uppercase transition-all hover:bg-white hover:text-[#1C2A28]"
          >
            Explore Ferry Routes & Island Info
          </Link>
        </div>
      </section>
    </div>
  )
}
