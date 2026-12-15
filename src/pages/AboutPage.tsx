import { useRouter } from "../router"
import { NeonPanel } from "../components/layout/NeonPanel"
import { NeonButton } from "../components/layout/NeonButton"
import styles from "./AboutPage.module.css"

type Credit = {
  source: string
  href: string
  licence?: string
  licenceHref?: string
  note: string
}

const CREDITS: Credit[] = [
  {
    source: "Simple Icons",
    href: "https://simpleicons.org",
    licence: "CC0-1.0",
    licenceHref: "https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md",
    note: "Most of the logos come from here.",
  },
  {
    source: "selfh.st/icons",
    href: "https://selfh.st/icons/",
    licence: "CC BY 4.0",
    licenceHref: "https://github.com/selfhst/icons/blob/main/LICENSE",
    note: "Self-hosted app icons by selfh.st, converted to ASCII.",
  },
  {
    source: "dashboard-icons",
    href: "https://github.com/homarr-labs/dashboard-icons",
    licence: "Apache-2.0",
    licenceHref: "https://github.com/homarr-labs/dashboard-icons/blob/main/LICENSE",
    note: "Homelab and dashboard icons by homarr-labs.",
  },
  {
    source: "theSVG",
    href: "https://thesvg.org",
    note: "Five logos kept as local copies in scripts/svg-thesvg.",
  },
  {
    source: "Hand-drawn",
    href: "https://github.com/atahan99/NeonSigils/tree/main/scripts/svg-manual",
    note: "Simple shapes drawn for NeonSigils when no source had the brand.",
  },
]

export const AboutPage = () => {
  const { navigate } = useRouter()

  return (
    <div className={styles.page}>
      <header className={styles.pageHead}>
        <div>
          <h1 className={styles.title}>ABOUT</h1>
          <p className={styles.subtitle}>
            How to play, where the logos come from, and who owns them.
          </p>
        </div>
        <NeonButton variant="primary" onClick={() => navigate("home")}>
          Back to Play
        </NeonButton>
      </header>

      <NeonPanel title="What is NeonSigils?" glow>
        <p className={styles.lead}>
          NeonSigils is an educational, fan-made tech-logo guessing game. It takes
          the logos of tools, languages, clouds, and services from across the IT
          world and renders them as glowing ASCII{" "}
          <span className={styles.accent}>sigils</span> for you to decode.
        </p>
        <p className={styles.body}>
          Each sigil starts as an SVG from an open icon set. A build step turns
          it into ASCII text, and the game ships only that text, so it never
          requests anything from the icon sources while you play.
        </p>
      </NeonPanel>

      <NeonPanel title="How to Play">
        <div className={styles.modes}>
          <div className={styles.mode}>
            <h3 className={styles.modeTitle}>Trivia</h3>
            <p className={styles.body}>
              A sigil flickers onto the grid. Type the name of the brand behind
              it before your signal decays. Faster, cleaner answers score higher.
            </p>
          </div>
          <div className={styles.mode}>
            <h3 className={styles.modeTitle}>Hangman</h3>
            <p className={styles.body}>
              Guess letters one at a time to progressively decode the sigil. Each
              correct letter sharpens the ASCII art; too many misses and the
              signal is lost.
            </p>
          </div>
        </div>
      </NeonPanel>

      <NeonPanel title="Credits & Sources">
        <p className={styles.body}>
          The logos are converted to ASCII when the site is built. Each one
          comes from the first source in its own list that has it.
        </p>
        <ul className={styles.creditList}>
          {CREDITS.map((credit) => (
            <li key={credit.source} className={styles.creditItem}>
              <a className={styles.creditSource} href={credit.href} target="_blank" rel="noreferrer">
                {credit.source}
              </a>
              <span className={styles.creditNote}>
                {credit.note}
                {credit.licence && credit.licenceHref && (
                  <>
                    {" Licence: "}
                    <a href={credit.licenceHref} target="_blank" rel="noreferrer">
                      {credit.licence}
                    </a>
                    .
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </NeonPanel>

      <NeonPanel title="Trademarks">
        <p className={styles.body}>
          NeonSigils is a fan-made quiz and is not affiliated with, endorsed by
          or sponsored by any of the brands it shows. Every brand name and logo
          is a trademark of its owner and appears here only as low-resolution
          ASCII art for the game. The NeonSigils name and its N sigil are
          original and use no third-party logo.
        </p>
      </NeonPanel>

      <footer className={styles.footer}>
        <NeonButton variant="green" onClick={() => navigate("home")}>
          Back to Play
        </NeonButton>
      </footer>
    </div>
  )
}
