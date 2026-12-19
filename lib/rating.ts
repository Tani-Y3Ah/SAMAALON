export type RatingSummaryData = { average: number; count: number }

export function ratingSummary(ratings: number[]): RatingSummaryData | null {
  if (ratings.length === 0) return null
  const total = ratings.reduce((sum, r) => sum + r, 0)
  return { average: total / ratings.length, count: ratings.length }
}
