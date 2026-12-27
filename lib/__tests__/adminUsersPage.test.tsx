import { afterEach, describe, expect, it, vi } from "vitest"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import AdminUsersPage from "@/app/admin/users/page"

const {
  findManyMock,
  transactionMock,
  redirectMock,
  revalidatePathMock,
  requireAdminMock,
} = vi.hoisted(() => ({
  findManyMock: vi.fn(),
  transactionMock: vi.fn(),
  redirectMock: vi.fn(),
  revalidatePathMock: vi.fn(),
  requireAdminMock: vi.fn(),
}))

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findMany: findManyMock },
    $transaction: transactionMock,
  },
}))

vi.mock("@/lib/adminAuth", () => ({
  requireAdmin: requireAdminMock,
}))

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
}))

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/admin/users",
}))

const adminUser = {
  id: "admin-1",
  name: "Admin User",
  email: "admin@example.com",
  role: "ADMIN",
  reviewBlockedAt: null,
  reviewBlockedReason: null,
  reviews: [],
}

const otherUser = {
  id: "user-1",
  name: "Regular Reviewer",
  email: "reviewer@example.com",
  role: "USER",
  reviewBlockedAt: null,
  reviewBlockedReason: null,
  reviews: [],
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("AdminUsersPage", () => {
  it("does not show a block form on the admin's own row", async () => {
    requireAdminMock.mockResolvedValue({
      id: adminUser.id,
      email: adminUser.email,
    })
    findManyMock.mockResolvedValue([adminUser, otherUser])

    render(await AdminUsersPage({ searchParams: Promise.resolve({}) }))

    const adminCard = screen
      .getByText(adminUser.email)
      .closest(".rounded-2xl") as HTMLElement
    const otherCard = screen
      .getByText(otherUser.email)
      .closest(".rounded-2xl") as HTMLElement

    expect(
      within(adminCard).queryByRole("button", { name: "Block" })
    ).toBeNull()
    expect(
      within(adminCard).getByText("You can't block your own account.")
    ).toBeTruthy()
    expect(
      within(otherCard).getByRole("button", { name: "Block" })
    ).toBeTruthy()
  })

  it("refuses to block the signed-in admin even with a crafted form", async () => {
    requireAdminMock.mockResolvedValue({
      id: adminUser.id,
      email: adminUser.email,
    })
    findManyMock.mockResolvedValue([adminUser, otherUser])
    transactionMock.mockResolvedValue(null)

    render(await AdminUsersPage({ searchParams: Promise.resolve({}) }))

    const otherCard = screen
      .getByText(otherUser.email)
      .closest(".rounded-2xl") as HTMLElement
    const form = otherCard.querySelector("form") as HTMLFormElement
    const userIdInput = form.querySelector(
      'input[name="userId"]'
    ) as HTMLInputElement
    userIdInput.value = adminUser.id

    fireEvent.submit(form)

    await waitFor(() => expect(redirectMock).toHaveBeenCalled())
    expect(String(redirectMock.mock.calls[0][0])).toContain(
      "You%20cannot%20block%20your%20own%20account"
    )
    expect(transactionMock).not.toHaveBeenCalled()
  })
})
