"use client"

import { useEffect, useRef, useState } from "react"
import { Input } from "@/components/ui/input"

type Props = {
  name: string
  defaultValue?: string
  placeholder?: string
  entity: "beaches" | "accommodations" | "blog" | "reviews"
  className?: string
}

function highlight(text: string, q: string) {
  if (!q) return text
  const idx = text.toLowerCase().indexOf(q.toLowerCase())
  if (idx === -1) return text
  const before = text.slice(0, idx)
  const match = text.slice(idx, idx + q.length)
  const after = text.slice(idx + q.length)
  return (
    <>
      {before}
      <span className="bg-amber-100 font-bold text-[#1C2A28]">{match}</span>
      {after}
    </>
  )
}

export function AdminSearchAutocomplete({
  name,
  defaultValue = "",
  placeholder,
  entity,
  className,
}: Props) {
  const [value, setValue] = useState(defaultValue)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(defaultValue.trim().length > 0)
  const [highlighted, setHighlighted] = useState(-1)
  const wrapperRef = useRef<HTMLDivElement>(null)

  const query = value.trim()
  const normalizedQuery = query.toLowerCase()
  const visibleSuggestions = suggestions.filter((s) =>
    s.toLowerCase().startsWith(normalizedQuery)
  )

  useEffect(() => {
    const q = value.trim()
    if (!q) return

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/admin/suggestions?entity=${entity}&q=${encodeURIComponent(q)}`,
          { signal: controller.signal }
        )
        if (!res.ok) throw new Error("Failed to load suggestions")
        const data = await res.json()
        const list: string[] = Array.isArray(data.suggestions)
          ? data.suggestions
          : []
        const normalized = q.toLowerCase()
        setSuggestions(
          list
            .filter(
              (s): s is string =>
                typeof s === "string" && s.toLowerCase().startsWith(normalized)
            )
            .slice(0, 8)
        )
        setOpen(true)
        setHighlighted(-1)
      } catch (error) {
        if ((error as { name?: string })?.name === "AbortError") return
        setSuggestions([])
        setOpen(false)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 250)

    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [value, entity])

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [])

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) return
    if (e.key === "Escape") {
      setOpen(false)
      setHighlighted(-1)
    } else if (loading) {
      return
    } else if (e.key === "ArrowDown" && visibleSuggestions.length > 0) {
      e.preventDefault()
      setHighlighted((prev) => (prev + 1) % visibleSuggestions.length)
    } else if (e.key === "ArrowUp" && visibleSuggestions.length > 0) {
      e.preventDefault()
      setHighlighted(
        (prev) =>
          (prev - 1 + visibleSuggestions.length) % visibleSuggestions.length
      )
    } else if (e.key === "Enter") {
      if (highlighted >= 0 && highlighted < visibleSuggestions.length) {
        e.preventDefault()
        setValue(visibleSuggestions[highlighted])
        setOpen(false)
      }
    }
  }

  const showDropdown = open && query.length >= 1

  return (
    <div
      ref={wrapperRef}
      className={`relative min-w-0 flex-1 ${className ?? ""}`}
    >
      <Input
        name={name}
        value={value}
        onChange={(e) => {
          const v = e.target.value
          setValue(v)
          setHighlighted(-1)
          if (!v.trim()) {
            setSuggestions([])
            setOpen(false)
            setLoading(false)
          } else {
            setOpen(true)
            setLoading(true)
          }
        }}
        onFocus={() => {
          if (visibleSuggestions.length > 0 && query.length >= 1) setOpen(true)
        }}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        autoComplete="off"
      />
      {showDropdown ? (
        <div className="absolute top-full right-0 left-0 z-20 mt-1 max-h-64 overflow-auto rounded-lg border bg-white shadow-md">
          {loading ? (
            <div className="text-muted-foreground px-3 py-2 text-xs">
              Searching...
            </div>
          ) : visibleSuggestions.length === 0 ? (
            <div className="text-muted-foreground px-3 py-2 text-xs">
              No matches found
            </div>
          ) : (
            visibleSuggestions.map((s, i) => (
              <button
                key={`${s}-${i}`}
                type="button"
                onClick={() => {
                  setValue(s)
                  setOpen(false)
                }}
                className={`hover:bg-muted flex w-full items-center px-3 py-2 text-left text-xs ${i === highlighted ? "bg-muted" : ""}`}
              >
                <span className="truncate">{highlight(s, query)}</span>
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}
