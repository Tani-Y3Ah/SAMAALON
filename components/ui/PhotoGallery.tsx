"use client"

import { useState } from "react"
import { SafeImage } from "@/components/ui/SafeImage"
import { Lightbox } from "@/components/ui/Lightbox"

export function PhotoGallery({
  images,
  alt,
}: {
  images: string[]
  alt: string
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const count = images.length

  const lightbox = openIndex !== null && (
    <Lightbox
      images={images}
      alt={alt}
      index={openIndex}
      onIndexChange={setOpenIndex}
      onClose={() => setOpenIndex(null)}
    />
  )

  if (count <= 1) {
    const className =
      "h-64 w-full overflow-hidden rounded-2xl bg-slate-100 sm:h-[420px]"
    const preview = (
      <SafeImage
        key={images[0]}
        src={images[0]}
        alt={alt}
        className="h-full w-full object-cover"
      />
    )
    return count === 1 ? (
      <>
        <button
          type="button"
          onClick={() => setOpenIndex(0)}
          aria-label="Open photo"
          className={className}
        >
          {preview}
        </button>
        {lightbox}
      </>
    ) : (
      <div className={className}>{preview}</div>
    )
  }

  const side = images.slice(1, 3)

  return (
    <>
      <div className="grid gap-2 md:grid-cols-[1.6fr_1fr]">
        <button
          type="button"
          onClick={() => setOpenIndex(0)}
          aria-label={`Open photo 1 of ${count}`}
          className="group relative h-64 w-full overflow-hidden rounded-2xl bg-slate-100 md:h-[420px]"
        >
          <SafeImage
            key={images[0]}
            src={images[0]}
            alt={alt}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </button>

        {side.length === 1 ? (
          <button
            type="button"
            onClick={() => setOpenIndex(1)}
            aria-label={`Open photo 2 of ${count}`}
            className="group h-64 w-full overflow-hidden rounded-2xl bg-slate-100 md:h-[420px]"
          >
            <SafeImage
              key={images[1]}
              src={images[1]}
              alt={`${alt} photo 2`}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2 md:h-[420px] md:grid-cols-1 md:grid-rows-2">
            {side.map((src, idx) => {
              const i = idx + 1
              return (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  onClick={() => setOpenIndex(i)}
                  aria-label={`Open photo ${i + 1} of ${count}`}
                  className="group relative h-36 w-full overflow-hidden rounded-2xl bg-slate-100 md:h-full"
                >
                  <SafeImage
                    key={src}
                    src={src}
                    alt={`${alt} photo ${i + 1}`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {count > 3 && idx === side.length - 1 && (
                    <span
                      className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50 text-3xl font-bold text-white"
                      aria-hidden="true"
                    >
                      +{count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {lightbox}
    </>
  )
}
