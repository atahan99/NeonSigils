import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "../router"
import { useSettings } from "../hooks/useSettings"
import { useSound } from "../hooks/useSound"
import { useGameSession } from "../hooks/useGameSession"
import { useRequireConfig } from "../hooks/useRequireConfig"
import { useEffectOnChange } from "../hooks/useEffectOnChange"
import type { GameConfig } from "../types/game"
import type { Difficulty } from "../types/logo"
import {
  hasNextLogo,
  isTimeAttack,
  startLivesFor,
  timeAttackDurationSeconds,
} from "../utils/gameSession"
import { isNearMiss } from "../utils/normalizeAnswer"
import { asciiFrame, renderAt, renderDifficulty, type AsciiFrame } from "../utils/asciiTransform"
import { buildGameSummary } from "../utils/runSummary"
import { tuningFor } from "../data/difficultyTuning"
import { getPlayCategoryName } from "../data/categories"
import { NeonPanel } from "../components/layout/NeonPanel"
import { AsciiLogo } from "../components/game/AsciiLogo"
import { ResultModal } from "../components/game/ResultModal"
import { QuitButton } from "../components/game/QuitButton"
import { GameHUD } from "../components/game/GameHUD"
import { AnswerInput } from "../components/game/AnswerInput"
import { HintPanel } from "../components/game/HintPanel"
import styles from "./TriviaGamePage.module.css"

type Frame = { variant: AsciiFrame; animated: boolean }

const FRAME_BY_DIFFICULTY: Record<Difficulty, Frame> = {
  easy: { variant: "clean", animated: false },
  medium: { variant: "glitched", animated: false },
  hard: { variant: "cropped", animated: false },
  expert: { variant: "glitched", animated: true },
}

const TriviaGame = ({ config }: { config: GameConfig }) => {
  const { navigate } = useRouter()
  const { settings } = useSettings()
  const play = useSound()
  const g = useGameSession(config)
  const { state, currentLogo } = g

  const preAnswerScore = useRef(state.score)
  useEffect(() => {
    if (state.status === "playing") preAnswerScore.current = state.score
  }, [state.status, state.score])

  useEffectOnChange(state.status, (_prev, next) => {
    if (next === "won") play("correct")
    else if (next === "gameover") play("gameover")
    else if (next === "lost") play("wrong")
  })

  useEffectOnChange(state.attempts, (prev, next) => {
    if (next > prev && state.status === "playing") play("wrong")
  })

  const isPlaying = state.status === "playing"
  const modalOpen = state.status === "won" || state.status === "lost" || state.status === "gameover"
  const isLast = state.status === "gameover" || !g.canContinue
  const result = state.lastResult ?? "wrong"
  const pointsDelta = state.score - preAnswerScore.current

  const tuning = tuningFor(config.difficulty)
  const timeAttack = isTimeAttack(state)
  const countdownSeconds = timeAttack ? undefined : tuning.triviaSeconds

  const retrying = isPlaying && state.lastResult === "wrong" && state.attempts > 0
  const attemptsLeft = Math.max(0, tuning.triviaAttempts - state.attempts)
  const [nearMiss, setNearMiss] = useState(false)

  const handleSubmit = (value: string) => {
    setNearMiss(currentLogo ? isNearMiss(value, currentLogo) : false)
    g.submitAnswer(value)
  }

  // replace: Back from results should not restart the finished run.
  const finishRun = () =>
    navigate("game-over", { summary: buildGameSummary(state, "trivia") }, { replace: true })

  const handleNext = () => {
    // The Time Attack clock may have run out while the result was open.
    if (isLast || !hasNextLogo(state, Date.now())) {
      finishRun()
      return
    }
    g.next()
  }

  const timeAttackSeconds = timeAttackDurationSeconds(state)
  const hudCountdown = timeAttack ? timeAttackSeconds : countdownSeconds
  const hudTimerStart = timeAttack ? state.startedAt : undefined
  const hudOnTimeout = timeAttack ? finishRun : g.timeout

  const look = renderDifficulty(config.difficulty, config.scope)
  const frame = FRAME_BY_DIFFICULTY[look]
  const asciiLines = useMemo(
    () => (currentLogo ? asciiFrame(renderAt(currentLogo, look), currentLogo.id, frame.variant) : []),
    [currentLogo, look, frame.variant],
  )
  const title = `${getPlayCategoryName(config.category)} // Trivia`

  return (
    <NeonPanel title={title} glow>
      <div className={styles.page}>
        <GameHUD
          state={state}
          maxLives={startLivesFor(config)}
          livesLabel="Lives"
          countdownSeconds={hudCountdown}
          timerStartedAt={hudTimerStart}
          onTimeout={hudOnTimeout}
        />

        <div className="sr-only" aria-live="polite">
          Score {state.score}
        </div>

        {retrying && (
          <p className={`text-danger ${styles.retry}`} role="status" aria-live="assertive">
            {nearMiss ? "SO CLOSE // 1 char off — " : "SIGNAL MISALIGNED // "}
            retry ({attemptsLeft} attempt{attemptsLeft === 1 ? "" : "s"} left)
          </p>
        )}

        {currentLogo ? (
          <>
            <div className={styles.ascii}>
              <AsciiLogo
                lines={asciiLines}
                variant={frame.variant}
                animated={frame.animated}
                size="lg"
                label="Decode this ASCII sigil."
              />
            </div>

            <AnswerInput
              key={`answer-${currentLogo.id}`}
              onSubmit={handleSubmit}
              disabled={!isPlaying}
              autocompleteEnabled={settings.autocomplete}
              difficulty={config.difficulty}
            />

            <HintPanel
              key={`hints-${currentLogo.id}`}
              logo={currentLogo}
              pool={state.pool}
              usedKinds={state.hint.usedKinds}
              onUseHint={g.useHint}
              difficulty={config.difficulty}
              showCategory={config.category === "mixed"}
              disabled={!isPlaying}
            />
          </>
        ) : (
          <p className="text-muted">No sigils available for this run.</p>
        )}

        <div className={styles.footer}>
          <QuitButton size="sm" onQuit={g.forfeit} />
        </div>
      </div>

      <ResultModal
        open={modalOpen}
        result={result}
        answerName={currentLogo?.name ?? "Unknown"}
        points={result === "correct" ? pointsDelta : undefined}
        isLast={isLast}
        onNext={handleNext}
      />
    </NeonPanel>
  )
}

export const TriviaGamePage = () => {
  const config = useRequireConfig()
  if (!config) return null

  return (
    <TriviaGame
      key={`${config.category}-${config.difficulty}-${config.scope}-${config.roundLength}-${config.modifiers.join(",")}`}
      config={config}
    />
  )
}
