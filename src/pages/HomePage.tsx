import { useRouter } from "../router"
import { ModeCard } from "../components/game/ModeCard"
import { NeonButton } from "../components/layout/NeonButton"
import { HeroSigil } from "../components/game/HeroSigil"
import { dailyConfig } from "../utils/daily"
import styles from "./HomePage.module.css"

export const HomePage = () => {
  const { navigate } = useRouter()

  const handleDaily = () => navigate("trivia", { config: dailyConfig("trivia") })
  const handleTrivia = () => navigate("category-select", { mode: "trivia" })
  const handleHangman = () => navigate("category-select", { mode: "hangman" })

  return (
    <div className={`${styles.home} anim-fade-in`}>
      <header className={styles.hero}>
        <HeroSigil />
        <div className={styles.heroText}>
          <h1 className={styles.title}>NeonSigils</h1>
          <p className={styles.subtitle}>
            Name 333 tech logos from their ASCII art: security, self-hosting and general tech.
          </p>
          <div className={styles.daily}>
            <NeonButton variant="green" size="lg" onClick={handleDaily}>
              Play today's Daily
            </NeonButton>
            <p className={styles.dailyNote}>
              Ten logos to type, the same for everyone. Resets at midnight UTC.
            </p>
          </div>
        </div>
      </header>

      <div className={styles.modes}>
        <ModeCard
          title="Trivia Mode"
          tagline="Read the ASCII art and type the logo's name before the timer runs out."
          accent="--neon-cyan"
          onSelect={handleTrivia}
        />
        <ModeCard
          title="Hangman Mode"
          tagline="Guess the name letter by letter. Right letters uncover the art, wrong ones cost a life."
          accent="--neon-magenta"
          onSelect={handleHangman}
        />
      </div>
    </div>
  )
}
