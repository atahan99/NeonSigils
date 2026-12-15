import type { LogoEntry } from "../types/logo"
import type { HintKind } from "../types/game"
import { getCategory } from "../data/categories"
import { shuffle } from "./random"
import { acceptedTokens, normalizeAnswer } from "./normalizeAnswer"
import { HINT_PENALTY, MULTIPLE_CHOICE_CAP } from "./scoring"

export type HintOption = {
  kind: HintKind
  label: string // button label, e.g. "DECRYPT HINT"
  penaltyNote: string
}

/** Score cost shown on a hint button, read from the scoring rules. */
export const penaltyNote = (kind: HintKind): string => {
  if (kind === "multipleChoice") return `caps score at ${MULTIPLE_CHOICE_CAP}`
  const penalty = HINT_PENALTY[kind]
  return penalty ? `-${Math.round(penalty * 100)}% score` : "no penalty"
}

// Trivia hint buttons and their UI copy / penalty note. Hangman has its own
// Boost Reveal button; in Trivia the logo is always fully shown.
export const HINT_OPTIONS: HintOption[] = [
  { kind: "text", label: "Decrypt Hint", penaltyNote: penaltyNote("text") },
  { kind: "category", label: "Trace Category", penaltyNote: penaltyNote("category") },
  { kind: "firstLetter", label: "Reveal First Char", penaltyNote: penaltyNote("firstLetter") },
  { kind: "multipleChoice", label: "Signal Options", penaltyNote: penaltyNote("multipleChoice") },
  { kind: "alias", label: "Known Alias", penaltyNote: penaltyNote("alias") },
]

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/**
 * Blank out the name and every accepted alias ("Caddyfile" -> "▒▒▒▒▒file").
 * Spaces, dots and hyphens inside a term are optional, as they are for answers.
 * A match must start a word; short terms ("ts", "Go") must also end one, so
 * they do not shred words like "tests" or "Google".
 */
export const redactName = (text: string, logo: Pick<LogoEntry, "name" | "aliases">): string => {
  const terms = [logo.name, ...logo.aliases].filter(Boolean).sort((a, b) => b.length - a.length)
  const pattern = terms
    .map((t) => {
      const body = t.split(/[\s._-]+/).map(escapeRegExp).join("[\\s._-]*")
      return `(?<![\\p{L}\\p{N}])${body}${t.length <= 3 ? "(?![\\p{L}\\p{N}])" : ""}`
    })
    .join("|")
  return text.replace(new RegExp(pattern, "giu"), (m) => "▒".repeat(m.length))
}

/**
 * An alias that is more than the name re-spaced ("wire shark"), so the hint
 * says something new. Aliases are accepted answers, so it is shown masked.
 */
export const usefulAlias = (
  logo: Pick<LogoEntry, "name" | "aliases">,
): string | undefined => {
  const name = normalizeAnswer(logo.name)
  const accepted = acceptedTokens(logo)
  return logo.aliases.find((a) => {
    const norm = normalizeAnswer(a)
    // The masked form keeps first letters, so "node package manager" would spell "npm".
    const initials = normalizeAnswer(maskAlias(a))
    return norm.length > 0 && norm !== name && !name.includes(norm) && !accepted.includes(initials)
  })
}

/** Keep each word's first character, hide the rest: "network mapper" -> "n______ m_____". */
export const maskAlias = (alias: string): string =>
  alias.replace(/[\p{L}\p{N}]+/gu, (word) => word[0] + "_".repeat(word.length - 1))

/** Resolve the text shown for a given hint kind for a specific logo. */
export const resolveHintText = (logo: LogoEntry, kind: HintKind, index = 0): string => {
  switch (kind) {
    case "text": {
      if (logo.hints.length === 0) return "No further intel available."
      return redactName(logo.hints[Math.min(index, logo.hints.length - 1)], logo)
    }
    case "category":
      return `Category: ${getCategory(logo.category).name}`
    case "firstLetter":
      return `Starts with "${logo.name.charAt(0).toUpperCase()}" and has ${
        logo.name.replace(/\s/g, "").length
      } characters.`
    case "alias": {
      const alias = usefulAlias(logo)
      return alias ? `Also known as: ${maskAlias(alias)}` : "No known alias."
    }
    case "reveal":
      return "Additional sigil fragments decrypted."
    case "multipleChoice":
      return "Select from the signal options below."
    default:
      return ""
  }
}

/**
 * Build multiple-choice options: the correct answer plus decoys drawn from
 * a pool of other logos. Returns shuffled display names.
 */
export const buildChoices = (
  logo: LogoEntry,
  pool: LogoEntry[],
  count = 4,
  rng: () => number = Math.random,
): string[] => {
  const decoys = shuffle(
    pool.filter((l) => l.id !== logo.id),
    rng,
  )
    .slice(0, count - 1)
    .map((l) => l.name)
  return shuffle([logo.name, ...decoys], rng)
}
