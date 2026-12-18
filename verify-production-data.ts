import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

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
