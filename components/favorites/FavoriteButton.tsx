"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Heart } from "lucide-react"

export function FavoriteButton({
  beachId,
  accommodationId,
  initialFavorited = false,
  variant = "pill",
}: {
  beachId?: string
  accommodationId?: string
  initialFavorited?: boolean
  variant?: "pill" | "heart"
}) {
  const router = useRouter()
  const [favorited, setFavorited] = useState<boolean>(initialFavorited)
  const [loading, setLoading] = useState(false)

  async function toggle() {
    setLoading(true)
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ beachId, accommodationId }),
      })
      if (res.status === 401) {
        const returnUrl =
          window.location.pathname +
          window.location.search +
          window.location.hash
        router.push(`/login?callbackUrl=${encodeURIComponent(returnUrl)}`)
      } else if (res.ok) {
        const data = await res.json()
        setFavorited(data.favorited)
      }
    } catch {
      // Leave the saved state unchanged so the visitor can retry.
    } finally {
      setLoading(false)
    }
  }

  if (variant === "heart") {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={loading}
        aria-label={favorited ? "Remove from saved" : "Save"}
        aria-pressed={favorited}
        className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-md backdrop-blur-md transition-all ${
          favorited
            ? "border-[#E07A5F] bg-white text-[#E07A5F]"
            : "border-white/70 bg-white/95 text-[#1C2A28] hover:text-[#E07A5F]"
        } ${loading ? "cursor-not-allowed opacity-60" : ""}`}
      >
        <Heart
          className="h-4 w-4"
          fill={favorited ? "currentColor" : "none"}
          aria-hidden="true"
        />
      </button>
    )
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold shadow-sm backdrop-blur-md transition-all ${
        favorited
          ? "border-[#E07A5F] bg-[#E07A5F] text-white"
          : "border-[#1C2A28]/15 bg-white text-[#1C2A28] hover:bg-[#FAF8F5]"
      } ${loading ? "cursor-not-allowed opacity-50" : ""}`}
    >
      <Heart
        className="h-3.5 w-3.5"
        fill={favorited ? "currentColor" : "none"}
        aria-hidden="true"
      />
      {favorited ? "Saved" : "Save"}
    </button>
  )
}
