"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { AlertCircle, CheckCircle2, X } from "lucide-react"

const ERROR_TOAST_MS = 5000
const NOTICE_TOAST_MS = 6000

export function AdminToast() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const key = searchParams.toString()
  const error = searchParams.get("error")
  const notice = searchParams.get("notice")
  const message = error ?? notice
  const [dismissedKey, setDismissedKey] = useState<string | null>(null)
  const visible = Boolean(message) && dismissedKey !== key
  const duration = error ? ERROR_TOAST_MS : NOTICE_TOAST_MS

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => {
      setDismissedKey(key)
      router.replace(pathname, { scroll: false })
    }, duration)
    return () => clearTimeout(timer)
  }, [message, duration, key, pathname, router])

  if (!visible || !message) return null

  function dismiss() {
    setDismissedKey(key)
    router.replace(pathname, { scroll: false })
  }

  return (
    <div
      key={key}
      role={error ? "alert" : "status"}
      className="fixed right-4 bottom-4 z-50 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border bg-white shadow-lg"
    >
      <div className="flex items-start gap-3 p-4">
        {error ? (
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            {error ? "Action failed" : "Success"}
          </p>
          <p className="text-muted-foreground text-xs break-words">{message}</p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss notification"
          className="hover:bg-muted rounded p-1"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div
        data-testid="toast-progress"
        aria-hidden="true"
        style={{ animationDuration: `${duration}ms` }}
        className={`toast-progress absolute inset-x-0 bottom-0 h-1 ${
          error ? "bg-red-600" : "bg-green-600"
        }`}
      />
    </div>
  )
}
