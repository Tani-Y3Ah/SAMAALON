const ROWS = [
  { stars: 5, label: "Excellent" },
  { stars: 4, label: "Good" },
  { stars: 3, label: "Average" },
  { stars: 2, label: "Poor" },
  { stars: 1, label: "Terrible" },
] as const

function overallLabel(avg: number) {
  if (avg >= 4.75) return "Excellent"
  if (avg >= 3.75) return "Very Good"
  if (avg >= 2.75) return "Average"
  if (avg >= 1.75) return "Poor"
  return "Terrible"
}

export function RatingSummary({ ratings }: { ratings: number[] }) {
  const total = ratings.length
  if (total === 0) return null
  const avg = ratings.reduce((sum, r) => sum + r, 0) / total
  const counts = new Map<number, number>()
  for (const r of ratings) counts.set(r, (counts.get(r) ?? 0) + 1)

  return (
    <div className="rounded-2xl border border-[#1C2A28]/10 bg-white p-6 shadow-sm">
      <div className="grid gap-6 sm:grid-cols-[180px_1fr] sm:items-center">
        <div className="rounded-xl bg-[#F5F6F5] p-5 text-center">
          <div className="font-serif text-4xl font-bold text-[#1C2A28]">
            {avg.toFixed(1)}
          </div>
          <div className="mt-1 text-xs font-bold text-[#1C2A28]">
            {overallLabel(avg)}
          </div>
          <div
            className="mt-3 flex justify-center gap-1"
            aria-label={`Average ${avg.toFixed(1)} out of 5`}
          >
            {[0, 1, 2, 3, 4].map((i) => {
              const fraction = Math.max(0, Math.min(1, avg - i))
              return (
                <span
                  key={i}
                  className="relative h-3.5 w-3.5 overflow-hidden rounded-full bg-[#D9DEDC]"
                >
                  <span
                    className="absolute inset-y-0 left-0 bg-[#2D6A4F]"
                    style={{ width: `${fraction * 100}%` }}
                  />
                </span>
              )
            })}
          </div>
          <div className="mt-1 text-[10px] text-[#5A6B68]">
            {total} {total === 1 ? "review" : "reviews"}
          </div>
        </div>

        <div className="space-y-2.5">
          {ROWS.map((row) => {
            const count = counts.get(row.stars) ?? 0
            const pct = (count / total) * 100
            return (
              <div key={row.stars} className="flex items-center gap-3 text-xs">
                <span className="w-16 shrink-0 text-[#1C2A28]">
                  {row.label}
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#E9ECEB]">
                  <div
                    className="h-full rounded-full bg-[#2D6A4F]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-5 shrink-0 text-right font-semibold text-[#1C2A28]">
                  {count}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
