"use client"

import { useRef, useState } from "react"
import { validateRemoteImageUrl } from "@/lib/imageUrl"

type RoomTypeData = {
  id: string
  name: string
  description: string | null
  price: string
  maxGuests: string | null
  amenities: string | null
}

type ImageData = { id: string; url: string; isLocal: boolean }

type Props = {
  accommodationId: string
  roomType: RoomTypeData
  initialImages: ImageData[]
  updateRoomType: (formData: FormData) => Promise<void>
}

function RemotePreview({ url }: { url: string }) {
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading")
  const validation = validateRemoteImageUrl(url)

  let safeUrl: string | null = null
  try {
    const parsed = new URL(url)
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      safeUrl = parsed.toString()
    }
  } catch {
    safeUrl = null
  }

  if (!validation.ok || !safeUrl) {
    return (
      <p className="text-xs text-red-600">
        {validation.ok ? "Invalid remote image URL" : validation.error} — {url}
      </p>
    )
  }
  return (
    <div className="flex items-center gap-2 rounded border p-2">
      <img
        src={safeUrl}
        alt="Preview"
        className="h-12 w-16 rounded object-cover"
        onLoad={() => setStatus("ok")}
        onError={() => setStatus("error")}
      />
      <span className="flex-1 truncate text-xs">{url}</span>
      {status === "loading" && (
        <span className="text-muted-foreground text-xs">Loading image...</span>
      )}
      {status === "error" && (
        <span className="text-xs text-red-600">Unable to load image</span>
      )}
      {status === "ok" && <span className="text-xs text-green-600">✓</span>}
    </div>
  )
}

export function EditRoomTypeForm({
  accommodationId,
  roomType,
  initialImages,
  updateRoomType,
}: Props) {
  const [images, setImages] = useState<ImageData[]>(initialImages)
  const [newRemoteInput, setNewRemoteInput] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const remoteEntries = newRemoteInput
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((rawUrl) => {
      try {
        const parsed = new URL(rawUrl)
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          return false
        }
        return validateRemoteImageUrl(parsed.toString()).ok
      } catch {
        return false
      }
    })

  return (
    <form
      action={updateRoomType}
      className="mt-4 grid gap-2 rounded-lg border p-4"
    >
      <input type="hidden" name="roomTypeId" value={roomType.id} />
      <input type="hidden" name="accommodationId" value={accommodationId} />

      <input
        name="name"
        defaultValue={roomType.name}
        required
        placeholder="Name (e.g. Deluxe)"
        className="rounded border px-2 py-1 text-sm"
      />
      <textarea
        name="description"
        defaultValue={roomType.description ?? ""}
        placeholder="Description"
        className="rounded border px-2 py-1 text-sm"
        rows={2}
      />

      <div className="grid gap-2 sm:grid-cols-3">
        <input
          name="price"
          defaultValue={roomType.price}
          required
          placeholder="Price (e.g. 3200)"
          type="number"
          step="0.01"
          className="rounded border px-2 py-1 text-sm"
        />
        <input
          name="maxGuests"
          defaultValue={roomType.maxGuests ?? ""}
          placeholder="Max Guests"
          type="number"
          className="rounded border px-2 py-1 text-sm"
        />
        <input
          name="amenities"
          defaultValue={roomType.amenities ?? ""}
          placeholder="Amenities (comma separated)"
          className="rounded border px-2 py-1 text-sm"
        />
      </div>

      {/* --- Existing images gallery --- */}
      <div className="mt-4">
        <h3 className="mb-2 text-xs font-medium">Existing images</h3>
        {images.length === 0 ? (
          <p className="text-muted-foreground mb-2 text-xs">No images.</p>
        ) : null}
        {images.map((img) => (
          <div
            key={img.id}
            className="mb-2 flex items-center gap-2 rounded border p-2"
          >
            <img
              src={img.url}
              alt={img.isLocal ? "Local upload" : "Remote URL"}
              className="h-12 w-16 rounded object-cover"
            />
            {img.isLocal ? (
              <span className="text-muted-foreground text-xs">
                /uploads/...
              </span>
            ) : (
              <a
                href={img.url}
                target="_blank"
                rel="noopener"
                className="text-primary text-xs underline"
              >
                Open
              </a>
            )}
            <button
              type="button"
              onClick={() =>
                setImages((prev) => prev.filter((p) => p.id !== img.id))
              }
              className="hover:bg-muted ml-auto rounded border px-2 py-1 text-xs"
            >
              Remove
            </button>
            <input type="hidden" name="keptImageIds" value={img.id} />
          </div>
        ))}
      </div>

      {/* --- Add new images: remote URLs --- */}
      <div className="mt-3">
        <h3 className="mb-1 text-xs font-medium">
          Add remote URLs (comma separated)
        </h3>
        <input
          name="newRemoteUrls"
          value={newRemoteInput}
          onChange={(e) => setNewRemoteInput(e.target.value)}
          placeholder="https://example.com/room1.jpg , https://example.com/room2.jpg"
          className="w-full rounded border px-2 py-1 text-sm"
        />
        {remoteEntries.length > 0 && (
          <div className="mt-2 space-y-2">
            {remoteEntries.map((url, i) => (
              <RemotePreview key={`${url}-${i}`} url={url} />
            ))}
          </div>
        )}
      </div>

      {/* --- Add new images: local upload --- */}
      <div className="mt-3">
        <h3 className="mb-1 text-xs font-medium">Or upload new files</h3>
        <input
          ref={fileInputRef}
          name="newUploadedFiles"
          type="file"
          multiple
          accept="image/*,image/apng,image/svg+xml"
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="hover:bg-muted rounded border px-3 py-2 text-xs transition-colors"
        >
          Browse Files
        </button>
        <p className="text-muted-foreground mt-1 text-xs">
          Allowed: JPEG, PNG, WebP. Max 5MB per file.
        </p>
      </div>

      <button
        type="submit"
        className="bg-primary text-primary-foreground mt-2 rounded px-3 py-2 text-sm"
      >
        Save Changes
      </button>
    </form>
  )
}
