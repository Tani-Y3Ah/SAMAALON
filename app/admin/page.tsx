import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import {
  ArrowRight,
  BedDouble,
  Flag,
  Hotel,
  Newspaper,
  Star,
  Umbrella,
  Users,
  type LucideIcon,
} from "lucide-react"

export default async function AdminPage() {
  const session = await auth()
  const role = (session?.user as unknown as { role?: string })?.role
  if (!session) redirect("/login?callbackUrl=%2Fadmin")
  if (role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">403 — Forbidden</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Admin only. Your role: {role ?? "USER"}.
        </p>
      </div>
    )
  }
  const [
    beachCount,
    accommodationCount,
    roomTypeCount,
    blogCount,
    blogPublished,
    reviewCount,
    reviewFlagged,
    userCount,
  ] = await Promise.all([
    prisma.beach.count(),
    prisma.accommodation.count(),
    prisma.roomType.count(),
    prisma.blogPost.count(),
    prisma.blogPost.count({ where: { published: true } }),
    prisma.review.count(),
    prisma.review.count({ where: { flagged: true } }),
    prisma.user.count(),
  ])

  const cards: {
    label: string
    value: number
    detail?: string
    href: string
    cta: string
    icon: LucideIcon
    alert?: boolean
  }[] = [
    {
      label: "Beaches",
      value: beachCount,
      href: "/admin/beaches",
      cta: "Manage beaches",
      icon: Umbrella,
    },
    {
      label: "Accommodations",
      value: accommodationCount,
      href: "/admin/accommodations",
      cta: "Manage accommodations",
      icon: Hotel,
    },
    {
      label: "Room Types",
      value: roomTypeCount,
      href: "/admin/accommodations",
      cta: "View accommodations",
      icon: BedDouble,
    },
    {
      label: "Blog Posts",
      value: blogCount,
      detail: `${blogPublished} published`,
      href: "/admin/blog",
      cta: "Manage blog",
      icon: Newspaper,
    },
    {
      label: "Reviews",
      value: reviewCount,
      detail: reviewFlagged > 0 ? `${reviewFlagged} flagged` : "None flagged",
      href: "/admin/reviews",
      cta: "Moderate reviews",
      icon: Flag,
      alert: reviewFlagged > 0,
    },
    {
      label: "Users",
      value: userCount,
      detail: "Total Google users",
      href: "/admin/users",
      cta: "Manage reviewers",
      icon: Users,
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#1C2A28]">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-xs text-[#5A6B68]">
          Server-verified ADMIN — overview and quick links.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#1C2A28]/10 bg-white px-4 py-3 text-xs text-[#5A6B68]">
        <Star className="h-3.5 w-3.5 text-[#2D6A4F]" aria-hidden />
        Signed in as{" "}
        <strong className="text-[#1C2A28]">{session.user?.email}</strong>
        <span aria-hidden>·</span>
        <span className="rounded-full bg-[#1C2A28] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
          {role}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.label}
              className={`flex flex-col rounded-2xl border bg-white p-5 shadow-sm ${
                card.alert
                  ? "border-amber-300 ring-1 ring-amber-200"
                  : "border-[#1C2A28]/10"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold tracking-widest text-[#5A6B68] uppercase">
                  {card.label}
                </p>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    card.alert
                      ? "bg-amber-100 text-amber-800"
                      : "bg-[#2D6A4F]/10 text-[#2D6A4F]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
              </div>
              <p className="mt-2 font-serif text-3xl font-bold text-[#1C2A28]">
                {card.value}
              </p>
              {card.detail ? (
                <p
                  className={`mt-1 text-xs ${
                    card.alert
                      ? "font-semibold text-amber-800"
                      : "text-[#5A6B68]"
                  }`}
                >
                  {card.detail}
                </p>
              ) : null}
              <Link
                href={card.href}
                className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#2D6A4F] hover:text-[#1C2A28]"
              >
                {card.cta}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          )
        })}
      </div>
    </div>
  )
}
