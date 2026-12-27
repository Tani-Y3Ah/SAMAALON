import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

export async function GET(req: Request) {
  const session = await auth()
  const role = (session?.user as unknown as { role?: string })?.role
  if (!session || role !== "ADMIN") {
    return NextResponse.json({ suggestions: [] }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const entity = searchParams.get("entity")
  const qRaw = (searchParams.get("q") ?? "").trim()
  if (!qRaw || qRaw.length < 1) return NextResponse.json({ suggestions: [] })
  const q = qRaw.slice(0, 100)

  const take = 8
  let suggestions: string[] = []

  try {
    if (entity === "beaches") {
      const rows = await prisma.beach.findMany({
        where: {
          OR: [
            { name: { startsWith: q, mode: "insensitive" } },
            { slug: { startsWith: q, mode: "insensitive" } },
            { location: { startsWith: q, mode: "insensitive" } },
          ],
        },
        take,
        orderBy: { createdAt: "desc" },
        select: { name: true, slug: true, location: true },
      })
      const set = new Set<string>()
      for (const r of rows) {
        if (r.name.toLowerCase().startsWith(q.toLowerCase())) set.add(r.name)
        if (r.slug.toLowerCase().startsWith(q.toLowerCase())) set.add(r.slug)
        if (r.location.toLowerCase().startsWith(q.toLowerCase()))
          set.add(r.location)
        if (set.size >= take) break
      }
      suggestions = Array.from(set).slice(0, take)
    } else if (entity === "accommodations") {
      const rows = await prisma.accommodation.findMany({
        where: {
          OR: [
            { name: { startsWith: q, mode: "insensitive" } },
            { slug: { startsWith: q, mode: "insensitive" } },
            { beach: { name: { startsWith: q, mode: "insensitive" } } },
          ],
        },
        take,
        orderBy: { createdAt: "desc" },
        include: { beach: { select: { name: true } } },
      } as never)
      const set = new Set<string>()
      for (const r of rows as unknown as {
        name: string
        slug: string
        beach: { name: string }
      }[]) {
        if (r.name.toLowerCase().startsWith(q.toLowerCase())) set.add(r.name)
        if (r.slug.toLowerCase().startsWith(q.toLowerCase())) set.add(r.slug)
        if (r.beach?.name.toLowerCase().startsWith(q.toLowerCase()))
          set.add(r.beach.name)
        if (set.size >= take) break
      }
      suggestions = Array.from(set).slice(0, take)
    } else if (entity === "blog") {
      const rows = await prisma.blogPost.findMany({
        where: {
          OR: [
            { title: { startsWith: q, mode: "insensitive" } },
            { slug: { startsWith: q, mode: "insensitive" } },
            { category: { name: { startsWith: q, mode: "insensitive" } } },
          ],
        },
        take,
        orderBy: { createdAt: "desc" },
        include: { category: { select: { name: true } } },
      } as never)
      const set = new Set<string>()
      for (const r of rows as unknown as {
        title: string
        slug: string
        category: { name: string } | null
      }[]) {
        if (r.title.toLowerCase().startsWith(q.toLowerCase())) set.add(r.title)
        if (r.slug.toLowerCase().startsWith(q.toLowerCase())) set.add(r.slug)
        if (r.category?.name.toLowerCase().startsWith(q.toLowerCase()))
          set.add(r.category.name)
        if (set.size >= take) break
      }
      suggestions = Array.from(set).slice(0, take)
    } else if (entity === "reviews") {
      const rows = await prisma.review.findMany({
        where: {
          OR: [
            { comment: { startsWith: q, mode: "insensitive" } },
            { user: { name: { startsWith: q, mode: "insensitive" } } },
            { user: { email: { startsWith: q, mode: "insensitive" } } },
            { beach: { name: { startsWith: q, mode: "insensitive" } } },
            { accommodation: { name: { startsWith: q, mode: "insensitive" } } },
          ],
        },
        take,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { name: true, email: true } },
          beach: { select: { name: true } },
          accommodation: { select: { name: true } },
        },
      } as never)
      const set = new Set<string>()
      for (const r of rows as unknown as {
        comment: string
        user: { name: string | null; email: string }
        beach: { name: string } | null
        accommodation: { name: string } | null
      }[]) {
        if (r.user?.name?.toLowerCase().startsWith(q.toLowerCase()))
          set.add(r.user.name)
        else if (r.user?.email.toLowerCase().startsWith(q.toLowerCase()))
          set.add(r.user.email)
        if (r.beach?.name.toLowerCase().startsWith(q.toLowerCase()))
          set.add(r.beach.name)
        if (r.accommodation?.name.toLowerCase().startsWith(q.toLowerCase()))
          set.add(r.accommodation.name)
        if (r.comment.toLowerCase().startsWith(q.toLowerCase())) {
          set.add(r.comment)
        }
        if (set.size >= take) break
      }
      suggestions = Array.from(set).slice(0, take)
    } else if (entity === "users") {
      const rows = await prisma.user.findMany({
        where: {
          OR: [
            { name: { startsWith: q, mode: "insensitive" } },
            { email: { startsWith: q, mode: "insensitive" } },
          ],
        },
        take,
        orderBy: { createdAt: "desc" },
        select: { name: true, email: true },
      })
      const set = new Set<string>()
      for (const r of rows) {
        if (r.name?.toLowerCase().startsWith(q.toLowerCase())) set.add(r.name)
        if (r.email.toLowerCase().startsWith(q.toLowerCase())) set.add(r.email)
        if (set.size >= take) break
      }
      suggestions = Array.from(set).slice(0, take)
    }
  } catch {
    suggestions = []
  }

  return NextResponse.json({ suggestions })
}
