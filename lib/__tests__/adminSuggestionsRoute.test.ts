import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  authMock,
  beachFindMany,
  accommodationFindMany,
  blogPostFindMany,
  reviewFindMany,
  userFindMany,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  beachFindMany: vi.fn(),
  accommodationFindMany: vi.fn(),
  blogPostFindMany: vi.fn(),
  reviewFindMany: vi.fn(),
  userFindMany: vi.fn(),
}))

vi.mock("@/lib/auth", () => ({ auth: authMock }))
vi.mock("@/lib/prisma", () => ({
  prisma: {
    beach: { findMany: beachFindMany },
    accommodation: { findMany: accommodationFindMany },
    blogPost: { findMany: blogPostFindMany },
    review: { findMany: reviewFindMany },
    user: { findMany: userFindMany },
  },
}))

import { GET } from "@/app/api/admin/suggestions/route"

beforeEach(() => {
  authMock.mockReset()
  beachFindMany.mockReset()
  accommodationFindMany.mockReset()
  blogPostFindMany.mockReset()
  reviewFindMany.mockReset()
  userFindMany.mockReset()
})

describe("admin suggestions route", () => {
  it("queries and returns only entries starting with the typed letters", async () => {
    authMock.mockResolvedValue({ user: { role: "ADMIN" } })
    beachFindMany.mockResolvedValue([
      { name: "Bantayan Beach", slug: "bantayan-beach", location: "Bantayan" },
      { name: "White Beach", slug: "white-beach", location: "Station 2" },
    ])

    const response = await GET(
      new Request("http://localhost/api/admin/suggestions?entity=beaches&q=b")
    )

    expect(response.status).toBe(200)
    expect(beachFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { name: { startsWith: "b", mode: "insensitive" } },
            { slug: { startsWith: "b", mode: "insensitive" } },
            { location: { startsWith: "b", mode: "insensitive" } },
          ],
        },
      })
    )
    const data = await response.json()
    expect(data.suggestions).toEqual([
      "Bantayan Beach",
      "bantayan-beach",
      "Bantayan",
    ])
  })

  it("returns the full review comment so long prefixes still match", async () => {
    authMock.mockResolvedValue({ user: { role: "ADMIN" } })
    const comment = "b".repeat(60)
    const query = comment.slice(0, 55)
    reviewFindMany.mockResolvedValue([
      {
        comment,
        user: { name: null, email: "user@example.com" },
        beach: null,
        accommodation: null,
      },
    ])

    const response = await GET(
      new Request(
        `http://localhost/api/admin/suggestions?entity=reviews&q=${query}`
      )
    )

    const data = await response.json()
    expect(data.suggestions).toEqual([comment])
  })

  it("returns accommodation prefixes for names, slugs, and beaches", async () => {
    authMock.mockResolvedValue({ user: { role: "ADMIN" } })
    accommodationFindMany.mockResolvedValue([
      {
        name: "Coral Bay Resort",
        slug: "coral-bay",
        beach: { name: "Coral Beach" },
      },
      {
        name: "Palm Resort",
        slug: "palm-resort",
        beach: { name: "White Beach" },
      },
    ])

    const response = await GET(
      new Request(
        "http://localhost/api/admin/suggestions?entity=accommodations&q=cor"
      )
    )

    expect(accommodationFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { name: { startsWith: "cor", mode: "insensitive" } },
            { slug: { startsWith: "cor", mode: "insensitive" } },
            { beach: { name: { startsWith: "cor", mode: "insensitive" } } },
          ],
        },
      })
    )
    const data = await response.json()
    expect(data.suggestions).toEqual([
      "Coral Bay Resort",
      "coral-bay",
      "Coral Beach",
    ])
  })

  it("returns blog post prefixes for titles, slugs, and categories", async () => {
    authMock.mockResolvedValue({ user: { role: "ADMIN" } })
    blogPostFindMany.mockResolvedValue([
      {
        title: "Island Hopping Guide",
        slug: "island-hopping",
        category: { name: "Island Life" },
      },
      { title: "Food Guide", slug: "food-guide", category: null },
    ])

    const response = await GET(
      new Request("http://localhost/api/admin/suggestions?entity=blog&q=island")
    )

    expect(blogPostFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { title: { startsWith: "island", mode: "insensitive" } },
            { slug: { startsWith: "island", mode: "insensitive" } },
            {
              category: { name: { startsWith: "island", mode: "insensitive" } },
            },
          ],
        },
      })
    )
    const data = await response.json()
    expect(data.suggestions).toEqual([
      "Island Hopping Guide",
      "island-hopping",
      "Island Life",
    ])
  })

  it("returns user prefixes for names and emails", async () => {
    authMock.mockResolvedValue({ user: { role: "ADMIN" } })
    userFindMany.mockResolvedValue([
      { name: "Maria", email: "maria@example.com" },
      { name: null, email: "mark@example.com" },
      { name: "Juan", email: "juan@example.com" },
    ])

    const response = await GET(
      new Request("http://localhost/api/admin/suggestions?entity=users&q=ma")
    )

    expect(userFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { name: { startsWith: "ma", mode: "insensitive" } },
            { email: { startsWith: "ma", mode: "insensitive" } },
          ],
        },
      })
    )
    const data = await response.json()
    expect(data.suggestions).toEqual([
      "Maria",
      "maria@example.com",
      "mark@example.com",
    ])
  })
})
