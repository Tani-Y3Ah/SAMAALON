import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { redirectWithNotice } from "@/lib/adminNotice"
import { blogCategorySchema } from "@/lib/validations/blog"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { AdminCreateModal } from "@/components/admin/AdminCreateModal"

async function createCategory(formData: FormData) {
  "use server"
  try {
    const raw = {
      name: String(formData.get("name") ?? ""),
      slug: String(formData.get("slug") ?? ""),
    }
    const parsed = blogCategorySchema.safeParse(raw)
    if (!parsed.success) throw new Error(parsed.error.issues[0].message)
    try {
      await prisma.blogCategory.create({ data: parsed.data })
    } catch (e: unknown) {
      const err = e as { code?: string }
      if (err.code === "P2002") throw new Error("Slug already taken")
      throw e
    }
    revalidatePath("/admin/blog/categories")
    revalidatePath("/admin/blog")
  } catch (e) {
    redirectWithNotice(
      `/admin/blog/categories`,
      "error",
      e instanceof Error ? e.message : "Failed to create category"
    )
  }
  redirectWithNotice(`/admin/blog/categories`, "notice", "Category created")
}

async function deleteCategory(formData: FormData) {
  "use server"
  try {
    const id = String(formData.get("id") ?? "")
    if (!id) return
    await prisma.blogCategory.delete({ where: { id } })
    revalidatePath("/admin/blog/categories")
    revalidatePath("/admin/blog")
  } catch (e) {
    redirectWithNotice(
      `/admin/blog/categories`,
      "error",
      e instanceof Error ? e.message : "Failed to delete category"
    )
  }
  redirectWithNotice(`/admin/blog/categories`, "notice", "Category deleted")
}

export default async function BlogCategoriesPage() {
  const categories = await prisma.blogCategory.findMany({
    orderBy: { name: "asc" },
  })
  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold">Manage Blog Categories</h1>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/admin/blog" />}
            className="h-9 w-full sm:w-auto"
          >
            Back to Blog Posts
          </Button>
          <AdminCreateModal
            triggerLabel="Create Category"
            title="Create Category"
            submitLabel="Create Category"
            action={createCategory}
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                name="name"
                placeholder="Name *"
                required
                className="flex-1 rounded border px-2 py-1 text-sm"
              />
              <input
                name="slug"
                placeholder="slug *"
                required
                pattern="[a-z0-9-]+"
                className="flex-1 rounded border px-2 py-1 text-sm"
              />
            </div>
          </AdminCreateModal>
        </div>
      </div>
      <div className="mt-6 space-y-2">
        {categories.map((c) => (
          <div
            key={c.id}
            className="flex flex-col gap-2 rounded border px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="min-w-0 break-words">
              {c.name} — {c.slug}
            </span>
            <form action={deleteCategory}>
              <input type="hidden" name="id" value={c.id} />
              <button
                type="submit"
                className="hover:bg-muted rounded border px-2 py-1 text-xs"
              >
                Delete
              </button>
            </form>
          </div>
        ))}
      </div>
    </div>
  )
}
