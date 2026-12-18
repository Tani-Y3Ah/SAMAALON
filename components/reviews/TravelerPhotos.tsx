export function TravelerPhotos({
  photos,
  reviewHref,
}: {
  photos: string[]
  reviewHref: string
}) {
  return (
    <section>
      <div className="mb-4 flex items-end justify-between">
        <h2 className="font-serif text-xl font-bold text-[#1C2A28]">
          Traveler photos ({photos.length})
        </h2>
        <a
          href={reviewHref}
          className="text-xs font-bold text-[#2D6A4F] underline-offset-4 hover:underline"
        >
          Add photos
        </a>
      </div>
      {photos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#1C2A28]/20 bg-white p-6 text-center text-xs text-[#5A6B68]">
          No traveler photos yet. Share yours in a review!
        </p>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {photos.map((url, i) => (
            <a
              key={`${url}-${i}`}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0"
            >
              <img
                src={url}
                alt={`Traveler photo ${i + 1}`}
                className="h-36 w-36 rounded-xl object-cover sm:h-44 sm:w-44"
              />
            </a>
          ))}
        </div>
      )}
    </section>
  )
}
