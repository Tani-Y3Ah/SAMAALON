import { auth } from "@/lib/auth"

export async function requireAdmin() {
  const session = await auth()
  const user = session?.user as
    { id?: string; email?: string | null; role?: string } | undefined
  if (!user || user.role !== "ADMIN") throw new Error("Forbidden: Admin only")
  return { id: user.id ?? null, email: user.email ?? null }
}
