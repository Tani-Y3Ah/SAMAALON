import { describe, expect, it } from "vitest"
import { normalizeProfanityText, findBadWords } from "../moderation/profanity"

describe("profanity detection", () => {
  it("normalizes leetspeak, case, accents, and repeated letters", () => {
    expect(normalizeProfanityText("PUT4NG")).toBe("putang")
    expect(normalizeProfanityText("G4G0!!!")).toBe("gago")
    expect(normalizeProfanityText("fuuuck")).toBe("fuck")
  })

  it("detects English, Tagalog, and Cebuano bad words", () => {
    expect(findBadWords("What the sh1t is this")).toContain("shit")
    expect(findBadWords("PUTANG INA MO")).toEqual(
      expect.arrayContaining(["putang", "putang ina"])
    )
    expect(findBadWords("G4go ka talaga")).toContain("gago")
    expect(findBadWords("yawa ka, giatay")).toEqual(
      expect.arrayContaining(["yawa", "yawa ka", "giatay"])
    )
  })

  it("matches elongated words with doubled consonants", () => {
    expect(findBadWords("what an asssshole")).toContain("asshole")
    expect(findBadWords("that is bullllshit")).toContain("bullshit")
    expect(findBadWords("as a classic assistant")).toEqual([])
  })

  it("does not flag benign words that merely contain a bad word", () => {
    expect(findBadWords("A classic beach with mango shakes and puto")).toEqual(
      []
    )
    expect(findBadWords("The assistant helped us book a room")).toEqual([])
  })

  it("does not repeat matched words", () => {
    const matches = findBadWords("fuck this fucking fuck")
    expect(matches.filter((word) => word === "fuck")).toHaveLength(1)
  })
})
