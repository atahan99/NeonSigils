import { useEffect, useState } from "react"
import { useRouter } from "../router"
import { useSettings } from "../hooks/useSettings"
import { getPlayCategoryName } from "../data/categories"
import { addLeaderboardEntry } from "../utils/leaderboardStorage"
import { formatAccuracy, formatDifficulty, formatDuration } from "../utils/format"
import { dailyShareText } from "../utils/runSummary"
import { NeonPanel } from "../components/layout/NeonPanel"
import { NeonButton } from "../components/layout/NeonButton"
import styles from "./GameOverPage.module.css"

export const GameOverPage = () => {
  const { navigate, params } = useRouter()
  const { settings } = useSettings()
  const summary = params.summary
  // Lives in history.state, so a refresh or Back can't save the same run twice.
  const saved = params.saved === true

  const [playerName, setPlayerName] = useState(settings.playerName)
  const [copied, setCopied] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  // Shown for manual copying when the clipboard API is blocked.
  const [shareFallback, setShareFallback] = useState("")

  useEffect(() => {
    if (!summary) navigate("home", {}, { replace: true })
  }, [summary, navigate])

  useEffect(() => {
    if (!copied) return
    const id = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(id)
  }, [copied])

  if (!summary) return null

  const handleSave = () => {
    const name = playerName.trim() || "OPERATOR"
    const stored = addLeaderboardEntry({
      playerName: name,
      score: summary.score,
      mode: summary.mode,
      category: summary.category,
      difficulty: summary.difficulty,
      correctCount: summary.correctCount,
      wrongCount: summary.wrongCount,
      accuracy: summary.accuracy,
      longestStreak: summary.longestStreak,
      durationSeconds: summary.durationSeconds,
      grade: summary.grade,
      modifiers: summary.modifiers,
      scope: summary.scope,
    })
    if (!stored) {
      setSaveFailed(true)
      return
    }
    navigate("game-over", { ...params, saved: true }, { replace: true })
  }

  const handleShare = async () => {
    const text = dailyShareText(summary)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setShareFallback(text)
    }
  }

  const modifierLabels: Record<string, string> = {
    suddenDeath: "Sudden Death",
    timeAttack: "Time Attack",
    daily: "Daily",
  }
  const perfectRun = summary.wrongCount === 0 && summary.correctCount > 0
  const verdict = summary.correctCount > summary.wrongCount ? "TRANSMISSION COMPLETE" : "CONNECTION TERMINATED"

  const stats: { label: string; value: string }[] = [
    { label: "Mode", value: summary.mode },
    { label: "Category", value: getPlayCategoryName(summary.category) },
    { label: "Difficulty", value: formatDifficulty(summary.difficulty, summary.scope) },
    { label: "Correct", value: String(summary.correctCount) },
    { label: "Wrong", value: String(summary.wrongCount) },
    { label: "Accuracy", value: formatAccuracy(summary.accuracy) },
    { label: "Longest Streak", value: String(summary.longestStreak) },
    { label: "Duration", value: formatDuration(summary.durationSeconds) },
  ]
  if (summary.modifiers && summary.modifiers.length > 0) {
    stats.push({
      label: "Modifiers",
      value: summary.modifiers.map((m) => modifierLabels[m] ?? m).join(", "),
    })
  }

  return (
    <div className={`${styles.page} anim-fade-in`}>
      <h1 className={`${styles.verdict} glitch`} data-text={verdict}>
        {verdict}
      </h1>

      <div className={styles.scoreWrap}>
        <span className={styles.scoreLabel}>Final Score</span>
        <span className={styles.score}>{summary.score}</span>
        {summary.grade && (
          <span className={styles.grade} data-grade={summary.grade}>
            RANK {summary.grade}
          </span>
        )}
        {perfectRun && <span className={styles.perfect}>PERFECT DECODE</span>}
      </div>

      <div className={styles.report}>
        <NeonPanel title="Session Report">
          <div className={styles.grid}>
            {stats.map((stat) => (
              <div key={stat.label} className={styles.stat}>
                <span className={styles.statLabel}>{stat.label}</span>
                <span className={styles.statValue}>{stat.value}</span>
              </div>
            ))}
          </div>
        </NeonPanel>

        <NeonPanel title="Hall of Signals" glow>
          {saved ? (
            <div className={styles.archived}>
              <p className={styles.archivedText}>SIGNAL ARCHIVED</p>
              <NeonButton variant="green" onClick={() => navigate("leaderboard")}>
                View Hall of Signals
              </NeonButton>
            </div>
          ) : (
            <div className={styles.saveRow}>
              <label className={styles.nameField}>
                <span className={styles.statLabel}>Operator Handle</span>
                <input
                  className={styles.nameInput}
                  type="text"
                  value={playerName}
                  maxLength={24}
                  onChange={(e) => setPlayerName(e.target.value)}
                />
              </label>
              <NeonButton variant="primary" onClick={handleSave}>
                Save to Hall of Signals
              </NeonButton>
              {saveFailed && (
                <p className="text-danger" role="alert">
                  Could not save: browser storage is unavailable.
                </p>
              )}
            </div>
          )}
        </NeonPanel>
      </div>

      {shareFallback && (
        <textarea
          className={styles.shareText}
          readOnly
          rows={4}
          value={shareFallback}
          aria-label="Daily result to copy"
          onFocus={(e) => e.currentTarget.select()}
        />
      )}

      <div className={styles.actions}>
        {summary.daily && (
          <NeonButton variant="green" onClick={handleShare}>
            {copied ? "Copied to Clipboard" : "Share Daily Result"}
          </NeonButton>
        )}
        <span className="sr-only" role="status">
          {copied ? "Copied to clipboard" : ""}
        </span>
        <NeonButton
          variant="magenta"
          onClick={() => navigate("category-select", { mode: summary.mode })}
        >
          Run Again
        </NeonButton>
        <NeonButton variant="ghost" onClick={() => navigate("home")}>
          Home
        </NeonButton>
      </div>
    </div>
  )
}
