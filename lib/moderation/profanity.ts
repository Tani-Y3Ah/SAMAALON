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

function tokenizeProfanityText(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/./g, (char) => LOOKALIKES[char] ?? char)
    .replace(/[^a-z]+/g, " ")
    .trim()
}

export function normalizeProfanityText(text: string) {
  return tokenizeProfanityText(text).replace(/(.)\1{2,}/g, "$1")
}

function tokenPattern(token: string) {
  let pattern = "^"
  for (let i = 0; i < token.length;) {
    let end = i + 1
    while (end < token.length && token[end] === token[i]) end += 1
    pattern += `${token[i]}{${end - i},}`
    i = end
  }
  return new RegExp(`${pattern}$`)
}

const normalizedEntries = BAD_WORDS.map((word) => ({
  word,
  patterns: tokenizeProfanityText(word)
    .split(" ")
    .filter(Boolean)
    .map(tokenPattern),
})).filter((entry) => entry.patterns.length > 0)

function containsPhrase(tokens: string[], patterns: RegExp[]) {
  for (let i = 0; i <= tokens.length - patterns.length; i += 1) {
    if (patterns.every((pattern, offset) => pattern.test(tokens[i + offset])))
      return true
  }
  return false
}

export function findBadWords(text: string): string[] {
  const tokens = tokenizeProfanityText(text).split(" ").filter(Boolean)
  if (tokens.length === 0) return []
  const matches: string[] = []
  for (const { word, patterns } of normalizedEntries) {
    if (containsPhrase(tokens, patterns)) matches.push(word)
  }
  return [...new Set(matches)]
}
