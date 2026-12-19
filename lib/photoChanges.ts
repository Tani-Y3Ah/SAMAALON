export type PhotoSnapshotEntry = [id: string, url: string]
export type CurrentPhoto = { id: string; url: string; sortOrder: number }

export function photoSnapshot(
  images: { id: string; url: string }[],
  legacyUrl?: string | null
) {
  const entries = images
    .map(({ id, url }): PhotoSnapshotEntry => [id, url])
    .sort(([a], [b]) => a.localeCompare(b))
  if (entries.length === 0 && legacyUrl) entries.push(["legacy", legacyUrl])
  return JSON.stringify(entries)
}

export function parsePhotoSnapshot(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null
  try {
    const parsed: unknown = JSON.parse(value)
    if (
      !Array.isArray(parsed) ||
      !parsed.every(
        (entry): entry is PhotoSnapshotEntry =>
          Array.isArray(entry) &&
          entry.length === 2 &&
          typeof entry[0] === "string" &&
          typeof entry[1] === "string"
      )
    ) {
      return null
    }
    return new Map(parsed)
  } catch {
    return null
  }
}

export function parseKeptImageIds(values: FormDataEntryValue[]) {
  return new Set(
    values.filter((value): value is string => typeof value === "string")
  )
}

export function planPhotoChanges({
  loadedIds,
  keptIds,
  currentImages,
}: {
  loadedIds: Set<string>
  // null = no snapshot submitted (JS disabled): keep every existing image
  keptIds: Set<string> | null
  currentImages: CurrentPhoto[]
}) {
  const removedIds = keptIds
    ? [...loadedIds].filter((id) => id !== "legacy" && !keptIds.has(id))
    : []
  const removed = new Set(removedIds)
  const retained = currentImages
    .filter(({ id }) => !removed.has(id))
    .sort((a, b) => a.sortOrder - b.sortOrder)
  const firstSortOrder =
    retained.reduce((max, image) => Math.max(max, image.sortOrder), -1) + 1
  return { removedIds, retained, firstSortOrder }
}
