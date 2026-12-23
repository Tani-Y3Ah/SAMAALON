import { BAD_WORDS } from "./badWords"

const LOOKALIKES: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "@": "a",
  "5": "s",
  $: "s",
  "6": "g",
  "7": "t",
  "8": "b",
  "9": "g",
  "+": "t",
}

export function normalizeProfanityText(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/./g, (char) => LOOKALIKES[char] ?? char)
    .replace(/(.)\1{2,}/g, "$1")
    .replace(/[^a-z]+/g, " ")
    .trim()
}

const normalizedEntries = BAD_WORDS.map((word) => ({
  word,
  tokens: normalizeProfanityText(word).split(" ").filter(Boolean),
})).filter((entry) => entry.tokens.length > 0)

function containsPhrase(tokens: string[], phrase: string[]) {
  for (let i = 0; i <= tokens.length - phrase.length; i += 1) {
    if (phrase.every((token, offset) => tokens[i + offset] === token))
      return true
  }
  return false
}

export function findBadWords(text: string): string[] {
  const tokens = normalizeProfanityText(text).split(" ").filter(Boolean)
  if (tokens.length === 0) return []
  const matches: string[] = []
  for (const { word, tokens: phrase } of normalizedEntries) {
    if (containsPhrase(tokens, phrase)) matches.push(word)
  }
  return [...new Set(matches)]
}
