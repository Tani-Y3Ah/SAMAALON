import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { ImageUploadField } from "@/components/admin/ImageUploadField"

afterEach(cleanup)

function selectFile(input: HTMLInputElement, file: File) {
  Object.defineProperty(input, "files", { value: [file], configurable: true })
  fireEvent.change(input)
}

describe("ImageUploadField", () => {
  it("shows a preview after selecting a valid image", () => {
    Object.defineProperty(URL, "createObjectURL", {
      value: vi.fn(() => "blob:preview"),
      configurable: true,
    })
    Object.defineProperty(URL, "revokeObjectURL", {
      value: vi.fn(),
      configurable: true,
    })
    const { container } = render(<ImageUploadField />)
    const input = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement
    selectFile(input, new File(["x"], "room.jpg", { type: "image/jpeg" }))
    expect(screen.getByAltText("room.jpg")).toBeTruthy()
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it("rejects HEIC with a visible error and no preview", () => {
    const { container } = render(<ImageUploadField />)
    const input = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement
    selectFile(input, new File(["x"], "IMG.HEIC", { type: "image/heic" }))
    expect(screen.getByRole("alert").textContent).toContain("IMG.HEIC")
    expect(container.querySelector("img")).toBeNull()
  })
})
