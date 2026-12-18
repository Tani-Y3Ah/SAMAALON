import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"
import { resolveSeedUrl } from "./lib/seedEnv"
import { PrismaClient } from "@prisma/client"

const connectionString = process.argv.includes("--preview")
  ? resolveSeedUrl(process.argv)
  : process.env.DATABASE_URL
if (!connectionString) throw new Error("Missing DATABASE_URL")
const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

async function main() {
  const [
    beaches,
    accommodations,
    roomTypes,
    beachImages,
    amenities,
    blogCategories,
    blogPosts,
    users,
    reviews,
    favoriteBeaches,
    favoriteAccommodations,
  ] = await Promise.all([
    prisma.beach.count(),
    prisma.accommodation.count(),
    prisma.roomType.count(),
    prisma.beachImage.count(),
    prisma.amenity.count(),
    prisma.blogCategory.count(),
    prisma.blogPost.count(),
    prisma.user.count(),
    prisma.review.count(),
    prisma.favoriteBeach.count(),
    prisma.favoriteAccommodation.count(),
  ])

  console.log({
    beaches,
    accommodations,
    roomTypes,
    beachImages,
    amenities,
    blogCategories,
    blogPosts,
    users,
    reviews,
    favoriteBeaches,
    favoriteAccommodations,
  })
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
