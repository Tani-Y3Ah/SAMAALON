import { describe, it, expect } from "vitest"
import { beachSchema } from "../validations/beach"
import { accommodationSchema } from "../validations/accommodation"
import { blogPostSchema, blogCategorySchema } from "../validations/blog"
import { roomTypeSchema } from "../validations/roomType"
import { createReviewSchema } from "../validations/review"
import { searchParamsSchema, parseSearchParams } from "../validations/search"

describe("beachSchema", () => {
  const valid = {
    name: "Paradise Beach",
    slug: "paradise-beach",
    location: "Samal",
    description: "Nice beach",
  }
  it("accepts valid beach", () => {
    expect(beachSchema.safeParse(valid).success).toBe(true)
  })
  it("rejects invalid slug uppercase", () => {
    expect(beachSchema.safeParse({ ...valid, slug: "Bad_Slug" }).success).toBe(
      false
    )
  })
  it("rejects empty name", () => {
    expect(beachSchema.safeParse({ ...valid, name: "" }).success).toBe(false)
  })
  it("accepts optional googleMapsUrl valid URL", () => {
    expect(
      beachSchema.safeParse({
        ...valid,
        googleMapsUrl: "https://maps.google.com/?q=1",
      }).success
    ).toBe(true)
  })
  it("accepts empty googleMapsUrl as /uploads path guard", () => {
    expect(beachSchema.safeParse({ ...valid, googleMapsUrl: "" }).success).toBe(
      true
    )
  })
})

describe("accommodationSchema", () => {
  const valid = {
    name: "Paradise Resort",
    slug: "paradise-resort",
    description: "Beachfront",
    beachId: "cuid123cuid123cuid123cuid1",
  }
  it("accepts valid accommodation", () => {
    // zod cuid validation requires specific format, use a valid cuid
    const validCuid = "cl123456789012345678901234"
    expect(
      accommodationSchema.safeParse({ ...valid, beachId: validCuid }).success
    ).toBe(true)
  })
  it("rejects invalid facebookUrl", () => {
    expect(
      accommodationSchema.safeParse({
        name: "x",
        slug: "x",
        description: "d",
        beachId: "cl123456789012345678901234",
        facebookUrl: "not-url",
      }).success
    ).toBe(false)
  })
})

describe("blogPostSchema & blogCategorySchema", () => {
  it("accepts valid blog post", () => {
    expect(
      blogPostSchema.safeParse({
        title: "Hello",
        slug: "hello",
        content: "World",
        categoryId: "",
      }).success
    ).toBe(true)
  })
  it("rejects invalid slug", () => {
    expect(
      blogPostSchema.safeParse({ title: "t", slug: "Bad Slug", content: "c" })
        .success
    ).toBe(false)
  })
  it("accepts valid category", () => {
    expect(
      blogCategorySchema.safeParse({ name: "Travel", slug: "travel" }).success
    ).toBe(true)
  })
  it("rejects category invalid slug", () => {
    expect(
      blogCategorySchema.safeParse({ name: "x", slug: "Invalid!" }).success
    ).toBe(false)
  })
})

describe("roomTypeSchema", () => {
  it("accepts valid room type", () => {
    expect(
      roomTypeSchema.safeParse({
        name: "Deluxe",
        price: 100,
        accommodationId: "cl123456789012345678901234",
      }).success
    ).toBe(true)
  })
  it("rejects negative price", () => {
    expect(
      roomTypeSchema.safeParse({
        name: "x",
        price: -1,
        accommodationId: "cl123456789012345678901234",
      }).success
    ).toBe(false)
  })
  it("accepts empty imageUrl", () => {
    expect(
      roomTypeSchema.safeParse({
        name: "x",
        price: 10,
        accommodationId: "cl123456789012345678901234",
        imageUrl: "",
      }).success
    ).toBe(true)
  })
})

describe("createReviewSchema", () => {
  const cuid = "cl123456789012345678901234"
  const base = {
    rating: 5,
    title: "Worth the trip",
    comment: "Great",
    visitedAt: "2020-12",
    travelType: "COUPLES" as const,
    beachId: cuid,
  }
  it("accepts beach review", () => {
    expect(createReviewSchema.safeParse(base).success).toBe(true)
  })
  it("accepts accommodation review", () => {
    expect(
      createReviewSchema.safeParse({
        ...base,
        rating: 4,
        comment: "Nice",
        beachId: undefined,
        accommodationId: cuid,
      }).success
    ).toBe(true)
  })
  it("rejects both beach and accommodation (XOR)", () => {
    expect(
      createReviewSchema.safeParse({
        ...base,
        accommodationId: cuid,
      }).success
    ).toBe(false)
  })
  it("rejects neither target", () => {
    expect(
      createReviewSchema.safeParse({ ...base, beachId: undefined }).success
    ).toBe(false)
  })
  it("rejects rating out of range", () => {
    expect(createReviewSchema.safeParse({ ...base, rating: 6 }).success).toBe(
      false
    )
  })
  it("rejects a missing title", () => {
    expect(createReviewSchema.safeParse({ ...base, title: "  " }).success).toBe(
      false
    )
  })
  it("rejects an invalid visit month", () => {
    expect(
      createReviewSchema.safeParse({ ...base, visitedAt: "2026-13" }).success
    ).toBe(false)
  })
  it("accepts the current UTC month and rejects the next month", () => {
    const now = new Date()
    const nextMonth = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1)
    )
    const parseMonth = (date: Date) =>
      createReviewSchema.safeParse({
        ...base,
        visitedAt: date.toISOString().slice(0, 7),
      }).success
    expect(parseMonth(now)).toBe(true)
    expect(parseMonth(nextMonth)).toBe(false)
  })
  it("rejects an unknown travel type", () => {
    expect(
      createReviewSchema.safeParse({ ...base, travelType: "ALONE" }).success
    ).toBe(false)
  })
  it("rejects more than 5 photos", () => {
    expect(
      createReviewSchema.safeParse({
        ...base,
        photos: Array.from({ length: 6 }, (_, i) => `/uploads/${i}.jpg`),
      }).success
    ).toBe(false)
  })
})

describe("searchParamsSchema & parseSearchParams", () => {
  it("parses amenities string to array", () => {
    const res = searchParamsSchema.parse({ amenities: "Swimming,WiFi" })
    expect(res.amenities).toEqual(["Swimming", "WiFi"])
  })
  it("parses amenities array with commas", () => {
    const res = parseSearchParams({ amenities: ["Swimming,WiFi", "Parking"] })
    expect(res.amenities).toEqual(["Swimming", "WiFi", "Parking"])
  })
  it("accepts empty and defaults page 1", () => {
    const res = searchParamsSchema.parse({})
    expect(res.page).toBe(1)
  })
  it("rejects rating over 5", () => {
    expect(searchParamsSchema.safeParse({ rating: 10 }).success).toBe(false)
  })
})
