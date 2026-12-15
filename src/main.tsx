import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource/jetbrains-mono/latin-400.css"
import "@fontsource/jetbrains-mono/latin-700.css"
import "@fontsource/share-tech-mono/latin-400.css"
import App from "./App"
import { reloadOnce } from "./components/layout/ErrorBoundary"
import "./styles/globals.css"
import "./styles/neon.css"
import "./styles/animations.css"

const rootEl = document.getElementById("root")
if (!rootEl) throw new Error("Root element #root not found")

window.addEventListener("vite:preloadError", reloadOnce)

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
