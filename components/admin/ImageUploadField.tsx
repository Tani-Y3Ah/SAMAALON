"use client"

import { useEffect, useRef, useState } from "react"
import { UPLOAD_ACCEPT, validateSelectedUploads } from "@/lib/uploadRules"

type Preview = { name: string; size: number; url: string }

export function ImageUploadField({
  name = "newUploadedFiles",
  multiple = true,
}: {
  name?: string
  multiple?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [previews, setPreviews] = useState<Preview[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return () => previews.forEach((p) => URL.revokeObjectURL(p.url))
  }, [previews])

  function clear() {
    if (inputRef.current) inputRef.current.value = ""
    setPreviews([])
    setError(null)
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    const check = validateSelectedUploads(files)
    if (!check.ok) {
      event.target.value = ""
      setPreviews([])
      setError(check.error)
      return
    }
    setError(null)
    setPreviews(
      files.map((file) => ({
        name: file.name,
        size: file.size,
        url: URL.createObjectURL(file),
      }))
    )
  }

  return (
    <div className="mt-3">
      <h3 className="mb-1 text-xs font-medium">
        Or upload new {multiple ? "files" : "file"}
      </h3>
      <input
        ref={inputRef}
        name={name}
        type="file"
        multiple={multiple}
        accept={UPLOAD_ACCEPT}
        className="hidden"
        onChange={handleChange}
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="hover:bg-muted rounded border px-3 py-2 text-xs transition-colors"
        >
          Browse Files
        </button>
        {previews.length > 0 && (
          <button
            type="button"
            onClick={clear}
            className="hover:bg-muted rounded border px-3 py-2 text-xs transition-colors"
          >
            Clear
          </button>
        )}
      </div>
      <p className="text-muted-foreground mt-1 text-xs">
        Allowed: JPEG, PNG, WebP. Max 5MB per file.
      </p>
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
      {previews.length > 0 && (
        <div className="mt-2 space-y-2">
          {previews.map((preview) => (
            <div
              key={preview.url}
              className="flex items-center gap-2 rounded border p-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview.url}
                alt={preview.name}
                className="h-12 w-16 rounded object-cover"
              />
              <span className="flex-1 truncate text-xs">{preview.name}</span>
              <span className="text-muted-foreground text-xs">
                {(preview.size / 1024 / 1024).toFixed(1)} MB
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
