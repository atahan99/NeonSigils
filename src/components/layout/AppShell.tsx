import { useRef, type MouseEvent, type ReactNode } from "react"
import { useSettings } from "../../hooks/useSettings"
import { Header } from "./Header"
import { Footer } from "./Footer"
import styles from "./AppShell.module.css"

type AppShellProps = {
  children: ReactNode
  /** Hide chrome (header/footer) for immersive game screens if needed. */
  bare?: boolean
}

export const AppShell = ({ children, bare = false }: AppShellProps) => {
  const { settings } = useSettings()
  const mainRef = useRef<HTMLElement>(null)

  // Following the href would change the hash, which is the route.
  const skipToMain = (event: MouseEvent) => {
    event.preventDefault()
    mainRef.current?.focus()
  }

  const shellClass = [styles.shell, settings.scanlines ? "scanlines" : ""]
    .filter(Boolean)
    .join(" ")

  return (
    <div className={shellClass}>
      <a className={styles.skip} href="#main" onClick={skipToMain}>
        Skip to content
      </a>
      <div className={styles.inner}>
        {!bare && <Header />}
        <main ref={mainRef} id="main" className={styles.main} tabIndex={-1}>
          {children}
        </main>
        {!bare && <Footer />}
      </div>
    </div>
  )
}
