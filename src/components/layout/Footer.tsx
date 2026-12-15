import { hashFor } from "../../router"
import styles from "./Footer.module.css"

export const Footer = () => (
  <footer className={styles.footer}>
    <span>
      NeonSigils // educational fan project. All trademarks belong to their owners.
    </span>
    <a href={hashFor("about")}>About &amp; Legal</a>
  </footer>
)
