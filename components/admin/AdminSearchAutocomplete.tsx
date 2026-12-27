"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { usePathname, useRouter } from "next/navigation"
import { X } from "lucide-react"
import { Input } from "@/components/ui/input"

type Entity = "beaches" | "accommodations" | "blog" | "reviews" | "users"

type Props = {
  name: string
  defaultValue?: string
  placeholder?: string
  entity: Entity
  className?: string
}

type FilterSelectProps = {
  name: string
  defaultValue?: string
  className?: string
  children: ReactNode
}

const MAX_QUERY_LENGTH = 100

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

export function AdminFilterSelect({
  name,
  defaultValue,
  className,
  children,
}: FilterSelectProps) {
  return (
    <select
      name={name}
      defaultValue={defaultValue}
      className={className}
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
    >
      {children}
    </select>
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
  const inputRef = useRef<HTMLInputElement>(null)
  const liveTimerRef = useRef<number | null>(null)
  const suppressSuggestionFetchRef = useRef<string | null>(null)
  const router = useRouter()
  const pathname = usePathname()

  const query = value.trim()
  const normalizedQuery = query.toLowerCase()
  const visibleSuggestions = suggestions.filter((s) =>
    s.toLowerCase().startsWith(normalizedQuery)
  )

  useEffect(() => {
    const q = value.trim()
    if (!q) {
      suppressSuggestionFetchRef.current = null
      return
    }
    const suppressed = suppressSuggestionFetchRef.current === q
    suppressSuggestionFetchRef.current = null
    if (suppressed) return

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
      const target = e.target as Node
      if (!wrapperRef.current?.contains(target)) {
        setOpen(false)
        const form = inputRef.current?.form
        if (
          (!form || !form.contains(target)) &&
          liveTimerRef.current !== null
        ) {
          window.clearTimeout(liveTimerRef.current)
          liveTimerRef.current = null
        }
      }
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [])

  useEffect(() => {
    return () => {
      if (liveTimerRef.current !== null) {
        window.clearTimeout(liveTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (document.activeElement === inputRef.current) return
    if (liveTimerRef.current !== null) {
      window.clearTimeout(liveTimerRef.current)
      liveTimerRef.current = null
    }
    setValue(defaultValue)
  }, [defaultValue])

  const buildUrl = (next: string) => {
    const params = new URLSearchParams()
    const form = inputRef.current?.form
    if (form) {
      for (const [key, fieldValue] of new FormData(form)) {
        if (typeof fieldValue !== "string" || key === name) continue
        if (fieldValue.trim()) params.set(key, fieldValue)
      }
    }
    const applied = next.trim().slice(0, MAX_QUERY_LENGTH)
    if (applied) params.set(name, applied)
    const queryString = params.toString()
    return queryString ? `${pathname}?${queryString}` : pathname
  }

  const navigateWithSearch = (next: string) => {
    router.replace(buildUrl(next), { scroll: false })
  }

  const cancelLiveSearch = () => {
    if (liveTimerRef.current !== null) {
      window.clearTimeout(liveTimerRef.current)
      liveTimerRef.current = null
    }
  }

  const scheduleLiveSearch = (next: string) => {
    cancelLiveSearch()
    liveTimerRef.current = window.setTimeout(() => {
      liveTimerRef.current = null
      navigateWithSearch(next)
    }, 250)
  }

  const selectSuggestion = (suggestion: string) => {
    cancelLiveSearch()
    const limited = suggestion.slice(0, MAX_QUERY_LENGTH)
    suppressSuggestionFetchRef.current = limited.trim()
    setValue(limited)
    if (inputRef.current) inputRef.current.value = limited
    setSuggestions([])
    setOpen(false)
    setLoading(false)
    setHighlighted(-1)
    navigateWithSearch(limited)
  }

  const clearSearch = () => {
    cancelLiveSearch()
    suppressSuggestionFetchRef.current = null
    setValue("")
    if (inputRef.current) inputRef.current.value = ""
    setSuggestions([])
    setOpen(false)
    setLoading(false)
    setHighlighted(-1)
    inputRef.current?.focus()
    navigateWithSearch("")
  }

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
        selectSuggestion(visibleSuggestions[highlighted])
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
        ref={inputRef}
        name={name}
        value={value}
        onChange={(e) => {
          const v = e.target.value
          setValue(v)
          setHighlighted(-1)
          scheduleLiveSearch(v)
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
        className="pr-8"
      />
      {value.length > 0 ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={clearSearch}
          className="text-muted-foreground hover:text-foreground absolute top-1/2 right-1.5 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      ) : null}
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
                onClick={() => selectSuggestion(s)}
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
