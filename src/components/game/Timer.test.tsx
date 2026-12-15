// @vitest-environment jsdom
import { act, render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { GameSessionState } from "../../types/game"
import { createSession } from "../../utils/gameSession"
import { GameHUD } from "./GameHUD"

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe("Timer in the trivia HUD", () => {
  it("fires one timeout per question, not again when the next question starts", () => {
    const onTimeout = vi.fn()
    const start = createSession(
      { mode: "trivia", category: "mixed", difficulty: "easy", roundLength: 10, modifiers: [], seed: "t" },
      Date.now(),
    )
    const hud = (state: GameSessionState) => (
      <GameHUD state={state} maxLives={3} countdownSeconds={5} onTimeout={onTimeout} />
    )
    const { rerender } = render(hud(start))

    act(() => vi.advanceTimersByTime(5200))
    expect(onTimeout).toHaveBeenCalledTimes(1)

    // The page resolves the question, then the player loads the next one.
    rerender(hud({ ...start, status: "lost" }))
    act(() => vi.advanceTimersByTime(1000))
    rerender(hud({ ...start, questionStartedAt: Date.now(), roundNumber: 2 }))
    act(() => vi.advanceTimersByTime(4000))
    expect(onTimeout).toHaveBeenCalledTimes(1)

    act(() => vi.advanceTimersByTime(1200))
    expect(onTimeout).toHaveBeenCalledTimes(2)
  })
})
