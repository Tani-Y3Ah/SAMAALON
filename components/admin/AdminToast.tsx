"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { AlertCircle, CheckCircle2, X } from "lucide-react"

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

  useEffect(() => {
    if (!message || error) return
    const timer = setTimeout(() => setDismissedKey(key), 6000)
    return () => clearTimeout(timer)
  }, [message, error, key])

  if (!visible || !message) return null

  function dismiss() {
    setDismissedKey(key)
    router.replace(pathname, { scroll: false })
  }

  return (
    <div
      role={error ? "alert" : "status"}
      className="fixed top-4 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] items-start gap-3 rounded-xl border bg-white p-4 shadow-lg"
    >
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
  )
}
