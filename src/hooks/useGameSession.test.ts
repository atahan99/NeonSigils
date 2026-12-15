import { describe, expect, it } from "vitest"
import type { GameConfig, GameSessionState } from "../types/game"
import { TIME_ATTACK_MS } from "../data/difficultyTuning"
import { createSession, hasNextLogo } from "../utils/gameSession"
import { guessableChars } from "../utils/hangman"
import { reducer, type Action } from "./useGameSession"

const config = (mode: GameConfig["mode"], over: Partial<GameConfig> = {}): GameConfig => ({
  mode,
  category: "mixed",
  difficulty: "easy",
  roundLength: 10,
  modifiers: [],
  seed: "test-seed",
  ...over,
})

const NOW = 1_700_000_000_000

const run = (state: GameSessionState, actions: Action[]) => actions.reduce(reducer, state)
const letters = "abcdefghijklmnopqrstuvwxyz".split("")
const solve = (state: GameSessionState, now = NOW): GameSessionState =>
  run(state, guessableChars(state.currentLogo!.name).map((letter) => ({ type: "hangman-letter", letter, now })))

describe("hangman", () => {
  it("solving a sigil scores it and counts one correct", () => {
    const start = createSession(config("hangman"), NOW)
    const name = start.currentLogo!.name
    const end = run(start, guessableChars(name).map((letter) => ({ type: "hangman-letter", letter, now: NOW })))
    expect(end.status).toBe("won")
    expect(end.correctCount).toBe(1)
    expect(end.score).toBeGreaterThan(0)
  })

  it("wrong letters cost lives but only a lost sigil counts as wrong", () => {
    const start = createSession(config("hangman"), NOW)
    const misses = letters.filter((l) => !guessableChars(start.currentLogo!.name).includes(l))
    const oneMiss = run(start, [{ type: "hangman-letter", letter: misses[0], now: NOW }])
    expect(oneMiss.lives).toBe(start.lives - 1)
    expect(oneMiss.wrongCount).toBe(0)

    const dead = run(start, misses.slice(0, start.lives).map((letter) => ({ type: "hangman-letter", letter, now: NOW })))
    expect(dead.status).toBe("gameover")
    expect(dead.wrongCount).toBe(1)
  })

  it("remembers the score each sigil started with", () => {
    const won = solve(createSession(config("hangman"), NOW))
    expect(won.roundStartScore).toBe(0)
    expect(run(won, [{ type: "next", now: NOW }]).roundStartScore).toBe(won.score)
  })

  it("correct letters do not shrink the solve bonus", () => {
    const start = createSession(config("hangman"), NOW)
    const fullyRevealed = { ...start, revealPercent: 95 }
    expect(solve(fullyRevealed).score).toBe(solve(start).score)
  })

  it("waiting for the sigil to re-encrypt does not raise the solve bonus", () => {
    const start = createSession(config("hangman", { difficulty: "expert" }), NOW)
    const decayed = run(start, Array.from({ length: 20 }, (): Action => ({ type: "decay" })))
    expect(decayed.revealPercent).toBeLessThan(start.revealPercent)
    expect(solve(decayed).score).toBe(solve(start).score)
  })

  it("the reveal hint lowers the solve bonus, once", () => {
    const start = createSession(config("hangman"), NOW)
    const once = run(start, [{ type: "hint", kind: "reveal" }])
    const twice = run(once, [{ type: "hint", kind: "reveal" }])
    expect(twice.revealPercent).toBe(once.revealPercent)
    expect(solve(once).score).toBeLessThan(solve(start).score)
  })

  it("idle decay never drops the reveal below the floor", () => {
    const start = createSession(config("hangman", { difficulty: "expert" }), NOW)
    const decayed = run(start, Array.from({ length: 100 }, (): Action => ({ type: "decay" })))
    expect(decayed.revealPercent).toBe(15)
    expect(run(decayed, [{ type: "decay" }])).toBe(decayed)
  })

  it("ignores a letter guessed twice", () => {
    const start = createSession(config("hangman"), NOW)
    const once = run(start, [{ type: "hangman-letter", letter: "q", now: NOW }])
    expect(run(once, [{ type: "hangman-letter", letter: "q", now: NOW }])).toBe(once)
  })
})

describe("trivia", () => {
  it("a correct answer wins the question", () => {
    const start = createSession(config("trivia"), NOW)
    const end = run(start, [{ type: "trivia-answer", guess: start.currentLogo!.name, now: NOW }])
    expect(end.status).toBe("won")
    expect(end.streak).toBe(1)
    expect(end.results).toEqual(["correct"])
  })

  it("is pure: the same actions give the same state", () => {
    const start = createSession(config("trivia"), NOW)
    const actions: Action[] = [
      { type: "trivia-answer", guess: start.currentLogo!.name, now: NOW + 3000 },
      { type: "next", now: NOW + 4000 },
    ]
    expect(run(start, actions)).toEqual(run(start, actions))
  })

  it("ignores hints once the question is resolved", () => {
    const start = createSession(config("trivia"), NOW)
    const won = run(start, [{ type: "trivia-answer", guess: start.currentLogo!.name, now: NOW }])
    expect(run(won, [{ type: "hint", kind: "text" }])).toBe(won)
  })

  it("easy allows a retry before the question is lost", () => {
    const start = createSession(config("trivia"), NOW)
    const first = run(start, [{ type: "trivia-answer", guess: "definitely wrong", now: NOW }])
    expect(first.status).toBe("playing")
    const second = run(first, [{ type: "trivia-answer", guess: "still wrong", now: NOW }])
    expect(second.status).toBe("lost")
    expect(second.wrongCount).toBe(1)
    expect(second.lives).toBe(start.lives - 1)
    expect(second.results).toEqual(["wrong"])
  })
})

describe("trivia timeout", () => {
  it("loses the question and a life, once", () => {
    const start = createSession(config("trivia"), NOW)
    const out = run(start, [{ type: "trivia-timeout" }])
    expect(out.status).toBe("lost")
    expect(out.timedOut).toBe(true)
    expect(out.lives).toBe(start.lives - 1)
    expect(run(out, [{ type: "trivia-timeout" }])).toBe(out)
  })
})

describe("sudden death", () => {
  it("starts with one life and ends the run on the first lost sigil", () => {
    const start = createSession(config("trivia", { modifiers: ["suddenDeath"] }), NOW)
    expect(start.lives).toBe(1)
    expect(run(start, [{ type: "trivia-timeout" }]).status).toBe("gameover")
  })
})

describe("time attack", () => {
  const start = createSession(config("trivia", { modifiers: ["timeAttack"] }), NOW)

  it("keeps serving sigils past the pool size until the deadline", () => {
    let state = start
    for (let i = 0; i < start.pool.length + 2; i++) state = run(state, [{ type: "next", now: NOW + 1000 }])
    expect(state.status).toBe("playing")
    expect(state.roundNumber).toBe(start.pool.length + 3)
  })

  it("ends the run once the deadline has passed", () => {
    expect(hasNextLogo(start, NOW + TIME_ATTACK_MS - 1)).toBe(true)
    expect(hasNextLogo(start, NOW + TIME_ATTACK_MS)).toBe(false)
    expect(run(start, [{ type: "next", now: NOW + TIME_ATTACK_MS }]).status).toBe("gameover")
  })
})

describe("forfeit", () => {
  it("ends the run and counts the current sigil as missed", () => {
    const start = createSession(config("trivia"), NOW)
    const end = run(start, [{ type: "forfeit" }])
    expect(end.status).toBe("gameover")
    expect(end.wrongCount).toBe(1)
    expect(end.lastResult).toBe("wrong")
  })
})

describe("daily seed", () => {
  const order = (seed: string, now: number) => createSession(config("trivia", { seed }), now).pool.map((l) => l.id)

  it("gives every player the same order, whenever they start", () => {
    expect(order("daily-2026-12-15", NOW)).toEqual(order("daily-2026-12-15", NOW + 3_600_000))
  })

  it("gives a different order for a different day", () => {
    expect(order("daily-2026-12-15", NOW)).not.toEqual(order("daily-2026-12-16", NOW))
  })
})
