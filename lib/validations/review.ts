import { z } from "zod"

export const TRAVEL_TYPES = [
  "BUSINESS",
  "COUPLES",
  "FAMILY",
  "FRIENDS",
  "SOLO",
] as const

export const TRAVEL_TYPE_LABELS: Record<(typeof TRAVEL_TYPES)[number], string> =
  {
    BUSINESS: "Business",
    COUPLES: "Couples",
    FAMILY: "Family",
    FRIENDS: "Friends",
    SOLO: "Solo",
  }

export const createReviewSchema = z
  .object({
    rating: z.coerce.number().int().min(1).max(5),
    title: z.string().trim().min(1).max(120),
    comment: z.string().trim().min(1).max(2500),
    visitedAt: z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, {
        message: "Pick the month and year you visited",
      })
      .refine((month) => month <= new Date().toISOString().slice(0, 7), {
        message: "Visit month cannot be in the future",
      }),
    travelType: z.enum(TRAVEL_TYPES),
    photos: z.array(z.string().min(1)).max(5).optional().default([]),
    beachId: z.string().cuid().optional(),
    accommodationId: z.string().cuid().optional(),
  })
  .refine((d) => (d.beachId ? !d.accommodationId : !!d.accommodationId), {
    message: "Review must target Beach OR Accommodation (XOR)",
    path: ["beachId"],
  })

export type CreateReviewInput = z.infer<typeof createReviewSchema>
