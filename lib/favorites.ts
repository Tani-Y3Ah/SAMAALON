import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function getFavoriteIds() {
  const session = await auth()
  const userId = (session?.user as { id?: string } | undefined)?.id
  if (!userId) {
    return {
      beachIds: new Set<string>(),
      accommodationIds: new Set<string>(),
    }
  }
  const [beaches, accommodations] = await Promise.all([
    prisma.favoriteBeach.findMany({
      where: { userId },
      select: { beachId: true },
    }),
    prisma.favoriteAccommodation.findMany({
      where: { userId },
      select: { accommodationId: true },
    }),
  ])
  return {
    beachIds: new Set(beaches.map((b) => b.beachId)),
    accommodationIds: new Set(accommodations.map((a) => a.accommodationId)),
  }
}
