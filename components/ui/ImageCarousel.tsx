"use client"

import { useState } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { SafeImage } from "@/components/ui/SafeImage"
import { Lightbox } from "@/components/ui/Lightbox"

export function ImageCarousel({
  images,
  alt,
  href,
  heightClass = "h-56",
  lightbox = false,
}: {
  images: string[]
  alt: string
  href?: string
  heightClass?: string
  lightbox?: boolean
}) {
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const safeIndex = Math.min(index, images.length - 1)
  const src = images[safeIndex]
  const multiple = images.length > 1

  const image = (
    <SafeImage
      key={src}
      src={src}
      alt={alt}
      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
    />
  )

  return (
    <div
      className={`relative ${heightClass} w-full overflow-hidden bg-slate-100`}
    >
      {href ? (
        <Link href={href} className="block h-full w-full" aria-label={alt}>
          {image}
        </Link>
      ) : lightbox ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Open ${alt} photo`}
          className="block h-full w-full cursor-zoom-in"
        >
          {image}
        </button>
      ) : (
        image
      )}

      {multiple && (
        <>
          <button
            type="button"
            onClick={() =>
              setIndex((safeIndex - 1 + images.length) % images.length)
            }
            aria-label="Previous photo"
            className="absolute top-1/2 left-2.5 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#123B2A]/90 text-white shadow-md transition-colors hover:bg-[#2D6A4F]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setIndex((safeIndex + 1) % images.length)}
            aria-label="Next photo"
            className="absolute top-1/2 right-2.5 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#123B2A]/90 text-white shadow-md transition-colors hover:bg-[#2D6A4F]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
            {images.map((url, i) => (
              <button
                key={`${url}-${i}`}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === safeIndex}
                className={`h-1.5 rounded-full transition-all ${
                  i === safeIndex
                    ? "w-4 bg-white"
                    : "w-1.5 bg-white/60 hover:bg-white/90"
                }`}
              />
            ))}
          </div>
        </>
      )}

      {lightbox && open && (
        <Lightbox
          images={images}
          alt={alt}
          index={safeIndex}
          onIndexChange={setIndex}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  )
}
