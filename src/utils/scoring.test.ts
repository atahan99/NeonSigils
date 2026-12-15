import { describe, expect, it } from "vitest"
import type { HintKind } from "../types/game"
import {
  computeAccuracy,
  gradeRun,
  runCompletionBonus,
  scoreHangmanSolve,
  scoreTriviaAnswer,
  streakBonus,
} from "./scoring"

const hint = (...usedKinds: HintKind[]) => ({ usedKinds, textHintsShown: 0 })

describe("computeAccuracy", () => {
  it("is correct / total, rounded to two places", () => {
    expect(computeAccuracy(2, 1)).toBe(0.67)
    expect(computeAccuracy(0, 0)).toBe(0)
  })
})

describe("gradeRun", () => {
  it("needs a clean run for S", () => {
    expect(gradeRun(1, true, "easy")).toBe("S")
    expect(gradeRun(1, false, "easy")).toBe("A")
    expect(gradeRun(0.4, false, "easy")).toBe("D")
  })
})

describe("streakBonus", () => {
  it("is capped", () => {
    expect(streakBonus(100, 50)).toBeLessThanOrEqual(50)
  })
})

describe("runCompletionBonus", () => {
  it("gives nothing to a run with no correct answers", () => {
    expect(runCompletionBonus({ correctCount: 0, wrongCount: 0, cleanRun: true, difficulty: "easy" })).toBe(0)
  })

  it("scales with difficulty", () => {
    const easy = runCompletionBonus({ correctCount: 5, wrongCount: 0, cleanRun: true, difficulty: "easy" })
    const expert = runCompletionBonus({ correctCount: 5, wrongCount: 0, cleanRun: true, difficulty: "expert" })
    expect(expert).toBe(easy * 2)
  })
})

describe("scoreTriviaAnswer", () => {
  const trivia = (over: Partial<Parameters<typeof scoreTriviaAnswer>[0]> = {}) =>
    scoreTriviaAnswer({ elapsedSeconds: 3, streak: 1, difficulty: "easy", hint: hint(), ...over })

  it("pays more for faster answers and scales with difficulty", () => {
    expect(trivia()).toBe(100)
    expect(trivia({ elapsedSeconds: 10 })).toBe(80)
    expect(trivia({ elapsedSeconds: 60 })).toBe(40)
    expect(trivia({ difficulty: "expert" })).toBe(200)
  })

  it("adds the streak bonus after hint penalties", () => {
    expect(trivia({ streak: 3 })).toBe(120)
    expect(trivia({ streak: 3, hint: hint("text") })).toBe(100)
  })

  it("stacks hint penalties up to 60%", () => {
    expect(trivia({ hint: hint("text") })).toBe(80)
    expect(trivia({ hint: hint("firstLetter") })).toBe(70)
    expect(trivia({ hint: hint("category") })).toBe(100)
    expect(trivia({ hint: hint("text", "alias", "firstLetter") })).toBe(40)
  })

  it("caps the score at 40 once multiple choice is used", () => {
    expect(trivia({ hint: hint("multipleChoice") })).toBe(40)
    expect(trivia({ elapsedSeconds: 60, hint: hint("multipleChoice", "text") })).toBe(32)
  })
})

describe("scoreHangmanSolve", () => {
  const solve = (over: Partial<Parameters<typeof scoreHangmanSolve>[0]> = {}) =>
    scoreHangmanSolve({
      livesRemaining: 3,
      elapsedSeconds: 10,
      hintRevealPercent: 0,
      difficulty: "easy",
      hint: hint(),
      ...over,
    })

  it("pays a base, a per-life bonus and a fast bonus", () => {
    expect(solve()).toBe(100 + 3 * 20 + 50)
    expect(solve({ elapsedSeconds: 40 })).toBe(160)
  })

  it("charges for hint-driven reveal and the reveal hint itself", () => {
    expect(solve({ hintRevealPercent: 20, hint: hint("reveal") })).toBeLessThan(solve({ hint: hint("reveal") }))
    expect(solve({ hint: hint("reveal") })).toBe(Math.round(210 * 0.6))
  })
})
