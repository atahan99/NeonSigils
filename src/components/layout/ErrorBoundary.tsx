import { Component, type ReactNode } from "react"
import { NeonPanel } from "./NeonPanel"
import { NeonButton } from "./NeonButton"

const RELOAD_KEY = "neonsigils.reloaded"

/** After a deploy an old tab asks for chunks that are gone; a reload gets the new
 *  ones. The guard stops a reload loop when the network is what failed. */
export const reloadOnce = () => {
  try {
    if (sessionStorage.getItem(RELOAD_KEY)) return
    sessionStorage.setItem(RELOAD_KEY, "1")
  } catch {
    return // no storage, no guard: leave it to the Reload button
  }
  window.location.reload()
}

export const clearReloadGuard = () => {
  try {
    sessionStorage.removeItem(RELOAD_KEY)
  } catch {
    /* storage unavailable */
  }
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <NeonPanel title="Signal lost" glow>
        <p role="alert">This page could not be loaded. Check your connection, then reload.</p>
        <NeonButton onClick={() => window.location.reload()}>Reload</NeonButton>
      </NeonPanel>
    )
  }
}
