"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { CheckCircle2, ImagePlus, LockKeyhole, Ban } from "lucide-react"
import { TRAVEL_TYPES, TRAVEL_TYPE_LABELS } from "@/lib/validations/review"

type PhotoDraft = { file: File; url: string }

function safePreviewUrl(url: string): string | null {
  try {
    const parsed = new URL(url)
    return parsed.protocol === "blob:" ? parsed.toString() : null
  } catch {
    return null
  }
}

export function ReviewForm({
  beachId,
  accommodationId,
  targetName,
  targetLocation,
  targetImage,
  redirectTo,
  onCreated,
  blocked = false,
}: {
  beachId?: string
  accommodationId?: string
  targetName?: string
  targetLocation?: string
  targetImage?: string
  redirectTo?: string
  onCreated?: () => void
  blocked?: boolean
}) {
  const pathname = usePathname()
  const router = useRouter()
  const loginHref = `/login?callbackUrl=${encodeURIComponent(pathname ?? "/")}`
  const [session, setSession] = useState<
    "loading" | "authenticated" | "unauthenticated"
  >("loading")
  const [rating, setRating] = useState(0)
  const [hovered, setHovered] = useState(0)
  const [visitedAt, setVisitedAt] = useState(() =>
    new Date().toISOString().slice(0, 7)
  )
  const [travelType, setTravelType] = useState("")
  const [title, setTitle] = useState("")
  const [comment, setComment] = useState("")
  const [photos, setPhotos] = useState<PhotoDraft[]>([])
  const [agreed, setAgreed] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const photosRef = useRef(photos)

  useEffect(() => {
    photosRef.current = photos
  }, [photos])

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((data) =>
        setSession(data?.user ? "authenticated" : "unauthenticated")
      )
      .catch(() => setSession("unauthenticated"))
  }, [])

  useEffect(() => {
    return () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url))
  }, [])

  function addPhotos(list: FileList | null) {
    if (!list) return
    const next = [...photos]
    for (const file of Array.from(list)) {
      if (next.length >= 5) break
      next.push({ file, url: URL.createObjectURL(file) })
    }
    setPhotos(next)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  function removePhoto(index: number) {
    URL.revokeObjectURL(photos[index].url)
    setPhotos((prev) => prev.filter((_, i) => i !== index))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (rating === 0) {
      setMsg({ text: "Please select a rating from 1 to 5.", ok: false })
      return
    }
    if (!travelType) {
      setMsg({ text: "Please tell us who you went with.", ok: false })
      return
    }
    if (!agreed) {
      setMsg({ text: "Please accept the review policy agreement.", ok: false })
      return
    }
    setSubmitting(true)
    setMsg(null)
    const body = new FormData()
    body.append("rating", String(rating))
    body.append("title", title)
    body.append("comment", comment)
    body.append("visitedAt", visitedAt)
    body.append("travelType", travelType)
    body.append("agreement", "true")
    if (beachId) body.append("beachId", beachId)
    if (accommodationId) body.append("accommodationId", accommodationId)
    photos.forEach((p) => body.append("photos", p.file))

    try {
      const res = await fetch("/api/reviews", { method: "POST", body })
      const data = await res.json()
      if (!res.ok) {
        setMsg({
          text: data.error ?? "Failed to submit review.",
          ok: false,
        })
      } else {
        setRating(0)
        setHovered(0)
        setTravelType("")
        setTitle("")
        setComment("")
        setAgreed(false)
        const latestPhotos = photosRef.current
        photosRef.current = []
        latestPhotos.forEach((p) => URL.revokeObjectURL(p.url))
        setPhotos([])
        setMsg({ text: "Your review is live!", ok: true })
        if (redirectTo) {
          router.push(redirectTo)
        } else {
          router.refresh()
        }
        onCreated?.()
      }
    } catch {
      setMsg({ text: "Failed to submit review.", ok: false })
    }
    setSubmitting(false)
  }

  if (session === "loading") {
    return (
      <div className="animate-pulse rounded-2xl border border-[#1C2A28]/10 bg-white p-6">
        <div className="mb-3 h-4 w-32 rounded bg-slate-100" />
        <div className="h-10 w-full rounded bg-slate-100" />
      </div>
    )
  }

  if (session === "unauthenticated") {
    return (
      <div className="flex flex-col items-start gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-6 sm:flex-row sm:items-center">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
          <LockKeyhole className="h-5 w-5" aria-hidden />
        </span>
        <div className="flex-1">
          <p className="text-sm font-bold text-[#1C2A28]">
            Login required to leave a review
          </p>
          <p className="mt-1 text-xs text-[#5A6B68]">
            Sign in with your Google account to share your experience and rate
            this destination.
          </p>
        </div>
        <Link
          href={loginHref}
          className="inline-flex items-center gap-2 rounded-full bg-[#1C2A28] px-5 py-2.5 text-xs font-bold whitespace-nowrap text-white transition-all hover:bg-[#2D6A4F]"
        >
          Sign in with Google
        </Link>
      </div>
    )
  }

  if (blocked) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-6 sm:flex-row sm:items-center">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-700">
          <Ban className="h-5 w-5" aria-hidden />
        </span>
        <div className="flex-1">
          <p className="text-sm font-bold text-[#1C2A28]">
            Your account is blocked from posting reviews
          </p>
          <p className="mt-1 text-xs text-[#5A6B68]">
            You can still browse destinations and read reviews. Contact the site
            administrator if you believe this was a mistake.
          </p>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[240px_1fr]">
      {/* Left summary */}
      <div>
        <h2 className="font-serif text-2xl leading-tight font-bold text-[#1C2A28]">
          Tell us, how was your visit?
        </h2>
        {targetName ? (
          <div className="mt-4 w-full max-w-[220px] overflow-hidden rounded-xl border border-[#1C2A28]/10 bg-white shadow-sm">
            {targetImage ? (
              <img
                src={targetImage}
                alt={targetName}
                className="h-36 w-full object-cover"
              />
            ) : null}
            <div className="p-3">
              <p className="text-xs font-bold text-[#1C2A28]">{targetName}</p>
              {targetLocation ? (
                <p className="mt-0.5 text-[11px] text-[#5A6B68]">
                  {targetLocation}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* Fields */}
      <div className="space-y-6">
        <div>
          <label className="mb-2 block text-xs font-bold text-[#1C2A28]">
            How would you rate your experience?
          </label>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => {
              const active = (hovered || rating) >= n
              return (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} out of 5`}
                  aria-pressed={rating === n}
                  onMouseEnter={() => setHovered(n)}
                  onMouseLeave={() => setHovered(0)}
                  onClick={() => setRating(n)}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A4F]/40 ${
                    active
                      ? "border-[#2D6A4F] bg-[#2D6A4F] text-white"
                      : "border-[#2D6A4F]/50 bg-white text-transparent hover:border-[#2D6A4F]"
                  }`}
                >
                  {n}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="review-visitedAt"
            className="mb-2 block text-xs font-bold text-[#1C2A28]"
          >
            When did you go?
          </label>
          <input
            id="review-visitedAt"
            type="month"
            value={visitedAt}
            max={new Date().toISOString().slice(0, 7)}
            onChange={(e) => setVisitedAt(e.target.value)}
            required
            className="rounded-full border border-[#1C2A28]/20 bg-white px-4 py-2 text-xs font-semibold text-[#1C2A28] focus:border-[#2D6A4F] focus:outline-none"
          />
        </div>

        <div>
          <span className="mb-2 block text-xs font-bold text-[#1C2A28]">
            Who did you go with?
          </span>
          <div className="flex flex-wrap gap-2">
            {TRAVEL_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={travelType === t}
                onClick={() => setTravelType(t)}
                className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
                  travelType === t
                    ? "border-[#2D6A4F] bg-[#2D6A4F] text-white"
                    : "border-[#1C2A28]/20 bg-white text-[#1C2A28] hover:border-[#2D6A4F]"
                }`}
              >
                {TRAVEL_TYPE_LABELS[t]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="review-comment"
            className="mb-2 block text-xs font-bold text-[#1C2A28]"
          >
            Write your review
          </label>
          <textarea
            id="review-comment"
            placeholder="Share what you loved, tips for other visitors, or things to watch out for..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={5}
            required
            maxLength={2500}
            className="w-full resize-none rounded-xl border border-[#1C2A28]/15 bg-white px-4 py-3 text-xs text-[#1C2A28] placeholder-[#5A6B68]/60 focus:border-[#2D6A4F] focus:outline-none"
          />
          <div className="mt-1 flex justify-between text-[10px] text-[#5A6B68]">
            <span>Write about your experience</span>
            <span>{comment.length}/2500</span>
          </div>
        </div>

        <div>
          <label
            htmlFor="review-title"
            className="mb-2 block text-xs font-bold text-[#1C2A28]"
          >
            Title of your review
          </label>
          <input
            id="review-title"
            placeholder="Give us the gist of your experience"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={120}
            className="w-full rounded-xl border border-[#1C2A28]/15 bg-white px-4 py-3 text-xs text-[#1C2A28] placeholder-[#5A6B68]/60 focus:border-[#2D6A4F] focus:outline-none"
          />
        </div>

        <div>
          <p className="text-xs font-bold text-[#1C2A28]">Add some photos</p>
          <p className="mt-0.5 text-[11px] text-[#5A6B68]">Optional</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => addPhotos(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={photos.length >= 5}
            className="mt-2 flex w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#1C2A28]/20 bg-white px-4 py-6 text-xs text-[#5A6B68] transition-colors hover:border-[#2D6A4F] hover:text-[#2D6A4F] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ImagePlus className="h-4 w-4" aria-hidden />
            <span className="font-semibold">
              {photos.length >= 5
                ? "Photo limit reached"
                : "Click to add photos"}
            </span>
            <span className="text-[10px]">
              JPEG, PNG or WebP · up to 5 · 5MB each
            </span>
          </button>
          {photos.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {photos.map((p, i) => {
                const previewUrl = safePreviewUrl(p.url)
                if (!previewUrl) return null
                return (
                  <div key={p.url} className="relative">
                    <img
                      src={previewUrl}
                      alt={p.file.name}
                      className="h-20 w-20 rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      aria-label={`Remove ${p.file.name}`}
                      className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#1C2A28] text-xs text-white"
                    >
                      ×
                    </button>
                  </div>
                )
              })}
            </div>
          ) : null}
        </div>

        <label className="flex items-start gap-3 text-[11px] leading-relaxed text-[#5A6B68]">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            required
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#2D6A4F]"
          />
          <span>
            I certify that this review is based on my own experience and is my
            genuine opinion. I understand that reviews must follow our review
            policy and that misleading or inappropriate content may be removed.
          </span>
        </label>

        <div className="space-y-2">
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#1C2A28] px-6 py-3 text-xs font-bold tracking-widest text-white uppercase transition-all hover:bg-[#2D6A4F] disabled:opacity-50"
          >
            {submitting ? "Continuing…" : "Continue"}
          </button>
          {msg && (
            <p
              className={`flex items-center justify-center gap-1.5 text-center text-xs font-semibold ${msg.ok ? "text-[#2D6A4F]" : "text-[#E07A5F]"}`}
            >
              {msg.ok ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
              ) : null}
              {msg.text}
            </p>
          )}
        </div>
      </div>
    </form>
  )
}
