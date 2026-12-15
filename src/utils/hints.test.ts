import { describe, expect, it } from "vitest"
import { ALL_LOGOS, MIN_POOL, logosForCategoryAndDifficulty } from "../data/logos"
import { acceptedTokens, isAnswerCorrect, normalizeAnswer } from "./normalizeAnswer"
import { maskAlias, redactName, resolveHintText, usefulAlias } from "./hints"
import { dailyShareText } from "./runSummary"
import { scopeFactor } from "./scoring"

describe("alias hint", () => {
  it("skips aliases that are just the name re-spaced", () => {
    expect(usefulAlias({ name: "Wireshark", aliases: ["wire shark"] })).toBeUndefined()
    expect(usefulAlias({ name: "Nmap", aliases: ["nmap", "network mapper"] })).toBe("network mapper")
  })

  it("never shows an accepted answer in full", () => {
    for (const logo of ALL_LOGOS) {
      expect(isAnswerCorrect(resolveHintText(logo, "alias").replace(/^Also known as: /, ""), logo)).toBe(false)
      // Text hints: no run of consecutive words may spell the name or an alias.
      const accepted = acceptedTokens(logo)
      logo.hints.forEach((_, i) => {
        const words = resolveHintText(logo, "text", i).split(/\s+/)
        for (let start = 0; start < words.length; start++) {
          for (let end = start + 1; end <= Math.min(words.length, start + 4); end++) {
            const phrase = words.slice(start, end).join(" ")
            expect(accepted, `${logo.name}: "${phrase}"`).not.toContain(normalizeAnswer(phrase))
          }
        }
      })
    }
  })

  it("masks all but each word's first character", () => {
    expect(maskAlias("network mapper")).toBe("n______ m_____")
  })
})

describe("text hints", () => {
  it("redact the answer's name", () => {
    expect(redactName("Configured with a simple Caddyfile.", { name: "Caddy", aliases: [] })).toBe(
      "Configured with a simple ▒▒▒▒▒file.",
    )
  })

  it("redact aliases too, without shredding ordinary words", () => {
    expect(redactName("Its name means 'Network Mapper'.", { name: "Nmap", aliases: ["network mapper"] })).toBe(
      "Its name means '▒▒▒▒▒▒▒▒▒▒▒▒▒▒'.",
    )
    expect(redactName("Its logo shows 'TS' in tests.", { name: "TypeScript", aliases: ["ts"] })).toBe(
      "Its logo shows '▒▒' in tests.",
    )
  })
})

describe("logo pool", () => {
  it("widens a thin tier to neighbours instead of falling back to everything", () => {
    const pool = logosForCategoryAndDifficulty("general-it-tech", "expert")
    expect(pool.length).toBeGreaterThanOrEqual(MIN_POOL)
    expect(pool.some((l) => l.difficulty === "easy")).toBe(false)
  })

  it("ignores logo difficulty when difficulty only affects rendering", () => {
    expect(logosForCategoryAndDifficulty("mixed", "expert", "render")).toHaveLength(ALL_LOGOS.length)
  })
})

describe("scope scoring", () => {
  it("gives half the difficulty bonus when only one axis is hard", () => {
    expect(scopeFactor({ difficulty: "expert", scope: "both" })).toBe(1)
    expect(2 * scopeFactor({ difficulty: "expert", scope: "logos" })).toBeCloseTo(1.5)
  })
})

describe("daily share", () => {
  it("prints one square per sigil and no answers", () => {
    const text = dailyShareText({
      score: 420, mode: "trivia", category: "mixed", difficulty: "medium",
      correctCount: 2, wrongCount: 1, accuracy: 0.67, longestStreak: 2,
      durationSeconds: 60, grade: "C", results: ["correct", "wrong", "correct"], daily: "2026-11-07",
    })
    expect(text).toContain("NeonSigils Daily 2026-11-07 · Trivia")
    expect(text).toContain("🟩🟥🟩")
    expect(text).toContain("2/3 · 420 pts · Rank C")
  })
})
