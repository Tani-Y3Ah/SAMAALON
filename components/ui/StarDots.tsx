export function StarDots({
  rating,
  size = "md",
}: {
  rating: number
  size?: "sm" | "md"
}) {
  const dim = size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3"
  const clamped = Math.max(0, Math.min(5, rating))
  return (
    <div
      className="flex items-center gap-1"
      role="img"
      aria-label={`${rating} out of 5`}
    >
      {[0, 1, 2, 3, 4].map((i) => {
        const fraction = Math.max(0, Math.min(1, clamped - i))
        return (
          <span
            key={i}
            className={`relative overflow-hidden rounded-full border border-[#2D6A4F] ${dim}`}
          >
            <span
              className="absolute inset-y-0 left-0 bg-[#2D6A4F]"
              style={{ width: `${fraction * 100}%` }}
            />
          </span>
        )
      })}
    </div>
  )
}
