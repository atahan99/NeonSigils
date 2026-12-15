import { lazy, Suspense, useEffect } from "react"
import { RouterProvider, useRouter, type RouteName } from "./router"
import { SettingsProvider } from "./hooks/useSettings"
import { AppShell } from "./components/layout/AppShell"
import { clearReloadGuard, ErrorBoundary } from "./components/layout/ErrorBoundary"
import { HomePage } from "./pages/HomePage"
import { GameOverPage } from "./pages/GameOverPage"
import { LeaderboardPage } from "./pages/LeaderboardPage"
import { SettingsPage } from "./pages/SettingsPage"
import { AboutPage } from "./pages/AboutPage"

// Pages that need the logo archive load it on demand, so the home page,
// leaderboard and settings don't download ~600 kB of ASCII art up front.
const CategorySelectPage = lazy(() =>
  import("./pages/CategorySelectPage").then((m) => ({ default: m.CategorySelectPage })),
)
const TriviaGamePage = lazy(() =>
  import("./pages/TriviaGamePage").then((m) => ({ default: m.TriviaGamePage })),
)
const HangmanGamePage = lazy(() =>
  import("./pages/HangmanGamePage").then((m) => ({ default: m.HangmanGamePage })),
)

// Shown while a lazy page and the logo archive download; reserves space so the
// footer doesn't jump up and back.
const ArchiveLoading = () => (
  <p className="archive-loading anim-flicker" role="status">
    Decrypting archive…
  </p>
)

const Page = ({ route }: { route: RouteName }) => {
  // Runs only once a lazy page has loaded; Suspense holds effects back until then.
  useEffect(clearReloadGuard, [])

  switch (route) {
    case "home":
      return <HomePage />
    case "category-select":
      return <CategorySelectPage />
    case "trivia":
      return <TriviaGamePage />
    case "hangman":
      return <HangmanGamePage />
    case "game-over":
      return <GameOverPage />
    case "leaderboard":
      return <LeaderboardPage />
    case "settings":
      return <SettingsPage />
    case "about":
      return <AboutPage />
    default:
      return <HomePage />
  }
}

// The key resets a caught error, and drops the old page while the next one loads.
const CurrentPage = () => {
  const { route } = useRouter()
  return (
    <ErrorBoundary key={route}>
      <Suspense fallback={<ArchiveLoading />}>
        <Page route={route} />
      </Suspense>
    </ErrorBoundary>
  )
}

export const App = () => (
  <SettingsProvider>
    <RouterProvider>
      <AppShell>
        <CurrentPage />
      </AppShell>
    </RouterProvider>
  </SettingsProvider>
)

export default App
