"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  Hotel,
  LayoutDashboard,
  Menu,
  Newspaper,
  Star,
  Umbrella,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"

const NAV_ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/beaches", label: "Beaches & Coves", icon: Umbrella },
  { href: "/admin/accommodations", label: "Accommodations", icon: Hotel },
  { href: "/admin/blog", label: "Travel Blog", icon: Newspaper },
  { href: "/admin/reviews", label: "Review Moderation", icon: Star },
  { href: "/admin/users", label: "Reviewers", icon: Users },
]

function isActivePath(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin"
  return pathname === href || pathname.startsWith(`${href}/`)
}

function SidebarLinks({
  pathname,
  onNavigate,
}: {
  pathname: string
  onNavigate?: () => void
}) {
  return (
    <>
      <Link
        href="/"
        onClick={onNavigate}
        className="flex w-full items-center gap-2 rounded-lg bg-white/10 px-3 py-2.5 text-sm font-bold tracking-wider text-white uppercase transition-colors hover:bg-white/15"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
        Back to Main Site
      </Link>

      <nav
        aria-label="Admin navigation"
        className="space-y-2 text-xs font-semibold tracking-wider uppercase"
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActivePath(pathname, href)
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 transition-colors ${
                active
                  ? "bg-[#2D6A4F] text-white"
                  : "text-white hover:bg-[#2D6A4F]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {label}
            </Link>
          )
        })}
      </nav>
    </>
  )
}

export function AdminSidebar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    panelRef.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
        menuButtonRef.current?.focus()
        return
      }
      if (event.key !== "Tab" || !panelRef.current) return
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        "a[href], button:not([disabled])"
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  function closeMenu() {
    setOpen(false)
    menuButtonRef.current?.focus()
  }

  return (
    <>
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-[#1C2A28] p-6 text-white md:sticky md:top-0 md:flex md:h-screen">
        <div className="space-y-6">
          <div>
            <Link
              href="/"
              className="font-serif text-xl font-bold tracking-[0.25em] text-white"
            >
              SAMAALON
            </Link>
            <span className="mt-1 block text-[10px] font-bold tracking-widest text-[#E07A5F] uppercase">
              Admin Workspace
            </span>
          </div>
          <SidebarLinks pathname={pathname} />
        </div>
        <div className="border-t border-white/10 pt-6 text-[11px] text-white/60">
          <span>Samaalon Admin v1.0</span>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-[#1C2A28] px-4 py-3 text-white md:hidden">
        <Link
          href="/"
          className="min-w-0 truncate font-serif text-base font-bold tracking-[0.18em]"
        >
          SAMAALON ADMIN
        </Link>
        <button
          ref={menuButtonRef}
          type="button"
          aria-label="Open admin navigation"
          aria-controls="admin-mobile-navigation"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>
      </header>

      {open ? (
        <div className="fixed inset-0 z-[60] md:hidden">
          <button
            type="button"
            aria-label="Close admin navigation"
            className="absolute inset-0 bg-black/50"
            onClick={closeMenu}
          />
          <div
            ref={panelRef}
            id="admin-mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            tabIndex={-1}
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col justify-between overflow-y-auto bg-[#1C2A28] p-6 text-white shadow-2xl outline-none"
          >
            <div className="space-y-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    href="/"
                    onClick={() => setOpen(false)}
                    className="font-serif text-xl font-bold tracking-[0.25em] text-white"
                  >
                    SAMAALON
                  </Link>
                  <span className="mt-1 block text-[10px] font-bold tracking-widest text-[#E07A5F] uppercase">
                    Admin Workspace
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Close admin navigation"
                  onClick={closeMenu}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>
              <SidebarLinks
                pathname={pathname}
                onNavigate={() => setOpen(false)}
              />
            </div>
            <div className="mt-6 border-t border-white/10 pt-6 text-[11px] text-white/60">
              <span>Samaalon Admin v1.0</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
