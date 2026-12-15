import type { GameConfig, GameMode } from "../types/game"

/** Today's Daily: the same run (mixed / medium / 10) for everyone until midnight UTC. */
export const dailyConfig = (mode: GameMode): GameConfig => ({
  mode,
  category: "mixed",
  difficulty: "medium",
  roundLength: 10,
  modifiers: ["daily"],
  seed: `daily-${new Date().toISOString().slice(0, 10)}`,
})
