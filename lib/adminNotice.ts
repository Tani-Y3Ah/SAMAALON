import { redirect } from "next/navigation"

export function redirectWithNotice(
  path: string,
  key: "notice" | "error",
  message: string
): never {
  const sep = path.includes("?") ? "&" : "?"
  redirect(
    `${path}${sep}${key}=${encodeURIComponent(message)}&at=${Date.now()}`
  )
}
