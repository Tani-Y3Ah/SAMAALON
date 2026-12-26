"use client"

import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"

type AdminCreateModalProps = {
  triggerLabel: string
  title: string
  submitLabel: string
  action: (formData: FormData) => void | Promise<void>
  children: ReactNode
}

export function AdminCreateModal({
  triggerLabel,
  title,
  submitLabel,
  action,
  children,
}: AdminCreateModalProps) {
  const [open, setOpen] = useState(false)
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const pointerStartTarget = useRef<EventTarget | null>(null)
  const pointerEndTarget = useRef<EventTarget | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!open || !dialog) return
    const previousOverflow = document.body.style.overflow
    dialog.showModal()
    closeRef.current?.focus()
    document.body.style.overflow = "hidden"
    return () => {
      if (dialog.open) dialog.close()
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  function closeDialog() {
    dialogRef.current?.close()
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <>
      <Button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="h-9 w-full sm:w-auto"
      >
        {triggerLabel}
      </Button>

      {open ? (
        <dialog
          ref={dialogRef}
          aria-labelledby={titleId}
          onCancel={(event) => {
            event.preventDefault()
            closeDialog()
          }}
          onPointerDown={(event) => {
            pointerStartTarget.current = event.target
          }}
          onPointerUp={(event) => {
            pointerEndTarget.current = event.target
          }}
          onClick={(event) => {
            const dialog = event.currentTarget
            if (
              pointerStartTarget.current === dialog &&
              pointerEndTarget.current === dialog &&
              event.target === dialog
            ) {
              closeDialog()
            }
            pointerStartTarget.current = null
            pointerEndTarget.current = null
          }}
          className="m-auto max-h-[90dvh] w-[min(42rem,calc(100vw-1.5rem))] max-w-none overflow-hidden rounded-xl border border-[#1C2A28]/10 bg-white p-0 text-[#1C2A28] shadow-2xl backdrop:bg-black/50"
        >
          <div className="flex max-h-[90dvh] flex-col">
            <div className="flex items-start justify-between gap-3 border-b border-[#1C2A28]/10 px-4 py-3 sm:px-6">
              <h2 id={titleId} className="text-lg font-bold">
                {title}
              </h2>
              <button
                ref={closeRef}
                type="button"
                aria-label="Close dialog"
                onClick={closeDialog}
                className="hover:bg-muted inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>

            <form action={action} className="flex min-h-0 flex-1 flex-col">
              <div className="grid gap-2 overflow-y-auto px-4 py-4 sm:px-6">
                {children}
              </div>
              <div className="flex flex-col-reverse gap-2 border-t border-[#1C2A28]/10 px-4 py-3 sm:flex-row sm:justify-end sm:px-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeDialog}
                  className="h-9"
                >
                  Cancel
                </Button>
                <Button type="submit" className="h-9">
                  {submitLabel}
                </Button>
              </div>
            </form>
          </div>
        </dialog>
      ) : null}
    </>
  )
}
