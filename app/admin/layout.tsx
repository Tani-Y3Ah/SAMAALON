import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { LockKeyhole } from "lucide-react"
import { Suspense } from "react"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { AdminToast } from "@/components/admin/AdminToast"

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  const role = (session?.user as unknown as { role?: string })?.role
  if (!session) redirect("/login?callbackUrl=%2Fadmin")
  if (role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <LockKeyhole
          size={36}
          strokeWidth={2}
          className="mx-auto mb-2 block text-[#1C2A28]"
          aria-hidden
        />
        <h1 className="font-serif text-3xl font-bold text-[#1C2A28]">
          403 — Access Restricted
        </h1>
        <p className="mt-2 text-xs text-[#5A6B68]">
          Admin privileges required. Current role:{" "}
          <strong className="uppercase">{role ?? "USER"}</strong>
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-full bg-[#1C2A28] px-6 py-2 text-xs font-bold text-white transition-all hover:bg-[#2D6A4F]"
        >
          Return to Home Page
        </Link>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5] md:flex-row">
      <AdminSidebar />

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-10">
          {children}
        </main>
      </div>
      <Suspense>
        <AdminToast />
      </Suspense>
    </div>
  )
}
