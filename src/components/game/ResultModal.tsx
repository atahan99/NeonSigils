import { useEffect, useRef } from "react"
import { NeonPanel } from "../layout/NeonPanel"
import { NeonButton } from "../layout/NeonButton"
import styles from "./ResultModal.module.css"

type ResultModalProps = {
  open: boolean
  result: "correct" | "wrong"
  answerName: string
  points?: number
  isLast: boolean
  onNext: () => void
}

/** Per-question verdict overlay: ACCESS GRANTED / SIGNAL CORRUPTED. */
export const ResultModal = ({
  open,
  result,
  answerName,
  points,
  isLast,
  onNext,
}: ResultModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!open || !dialog) return
    // Also moves focus to the only button.
    dialog.showModal()
    return () => dialog.close()
  }, [open])

  if (!open) return null

  const granted = result === "correct"
  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      role="alertdialog"
      aria-label={granted ? "Access granted" : "Signal corrupted"}
      // Escape advances like the button; just closing would strand the run.
      onCancel={(event) => {
        event.preventDefault()
        onNext()
      }}
    >
      <NeonPanel glow className={`${styles.modal} anim-pop-in`}>
        <div className={`${styles.verdict} ${granted ? styles.granted : styles.denied}`}>
          {granted ? "ACCESS GRANTED" : "SIGNAL CORRUPTED"}
        </div>
        <p className={styles.answer}>
          The sigil was <b>{answerName}</b>
        </p>
        {granted && points != null && (
          <p className={styles.points}>+{points} pts</p>
        )}
        <div className={styles.actions}>
          <NeonButton
            variant={granted ? "green" : "primary"}
            onClick={onNext}
          >
            {isLast ? "View Results" : "Load Next Sigil"}
          </NeonButton>
        </div>
      </NeonPanel>
    </dialog>
  )
}
