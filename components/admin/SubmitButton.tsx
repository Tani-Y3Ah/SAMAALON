"use client"

import type { ReactNode } from "react"
import { useFormStatus } from "react-dom"
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

export function SubmitButton({
  children = "Save Changes",
  pendingLabel = "Saving...",
  className,
}: {
  children?: ReactNode
  pendingLabel?: string
  className?: string
}) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={cn(
        "bg-primary text-primary-foreground inline-flex items-center justify-center gap-2 rounded px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60",
        className
      )}
    >
      {pending && (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      )}
      {pending ? pendingLabel : children}
    </button>
  )
}
