import { beforeEach, describe, expect, it, vi } from "vitest"

const { authMock, beachFindMany, reviewFindMany } = vi.hoisted(() => ({
  authMock: vi.fn(),
  beachFindMany: vi.fn(),
  reviewFindMany: vi.fn(),
}))

vi.mock("@/lib/auth", () => ({ auth: authMock }))
vi.mock("@/lib/prisma", () => ({
  prisma: {
    beach: { findMany: beachFindMany },
    accommodation: { findMany: vi.fn() },
    blogPost: { findMany: vi.fn() },
    review: { findMany: reviewFindMany },
  },
}))

import { GET } from "@/app/api/admin/suggestions/route"

beforeEach(() => {
  authMock.mockReset()
  beachFindMany.mockReset()
  reviewFindMany.mockReset()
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
})
