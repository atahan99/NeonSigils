import { expect, test } from "@playwright/test"

test("a trivia run reaches the results and saves to the leaderboard once", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", { name: /Trivia Mode/ }).click()
  await page.getByRole("button", { name: /^Mixed \/ Chaos/ }).click()

  // Two wrong answers lose the first sigil on Easy.
  const input = page.getByPlaceholder("type the sigil name…")
  for (const guess of ["zzzz not a logo", "qqqq still not"]) {
    await input.fill(guess)
    await input.press("Enter")
  }
  const verdict = page.getByRole("alertdialog", { name: "Signal corrupted" })
  await expect(verdict).toContainText("The sigil was")
  await verdict.getByRole("button", { name: "Load Next Sigil" }).click()

  await page.getByRole("button", { name: "Quit" }).click()
  await page.getByRole("button", { name: "End Run" }).click()
  await page.getByRole("button", { name: "View Results" }).click()

  await expect(page).toHaveURL(/#\/results$/)
  await expect(page.getByRole("heading", { name: "CONNECTION TERMINATED" })).toBeVisible()
  await page.getByRole("button", { name: "Save to Hall of Signals" }).click()
  await expect(page.getByText("SIGNAL ARCHIVED")).toBeVisible()

  // A refresh must not offer to save the same run again.
  await page.reload()
  await expect(page.getByRole("button", { name: "Save to Hall of Signals" })).toHaveCount(0)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("neonsigils.leaderboard.v1") ?? "[]").length)
  expect(saved).toBe(1)
})

test("hangman accepts on-screen letters and tracks lives on the gallows", async ({ page }) => {
  await page.goto("/#/play/hangman")
  await page.getByRole("button", { name: /^Security & Networking/ }).click()
  await page.getByRole("button", { name: /^Letter Q,/ }).click()
  await page.getByRole("button", { name: /^Letter X,/ }).click()
  await expect(page.getByText(/^Trace \d\/6$/)).toBeVisible()
})

test("pages ship link-preview metadata", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /og\.png$/)
})

test("a timed-out question does not time out the next one", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("neonsigils.settings.v1", JSON.stringify({ difficulty: "expert" })),
  )
  await page.goto("/#/play/trivia")
  await page.getByRole("button", { name: /^Mixed \/ Chaos/ }).click()

  const verdict = page.getByRole("alertdialog")
  await expect(verdict).toBeVisible({ timeout: 15_000 })
  await verdict.getByRole("button", { name: "Load Next Sigil" }).click()
  await page.waitForTimeout(2000)
  await expect(verdict).toHaveCount(0)
  await expect(page.getByPlaceholder("type the sigil name…")).toBeEnabled()
})

test("each route sets its own title and link navigation moves focus to main", async ({ page }) => {
  await page.goto("/")
  await expect(page).toHaveTitle("NeonSigils // Decode the Sigil")
  await expect(page.locator("main")).not.toBeFocused()

  const nav = page.getByRole("navigation", { name: "Primary" })
  for (const label of ["Scores", "Settings", "About"]) {
    await nav.getByRole("link", { name: label }).click()
    await expect(page).toHaveTitle(`${label} // NeonSigils`)
    await expect(nav.getByRole("link", { name: label })).toHaveAttribute("aria-current", "page")
    await expect(page.locator("main")).toBeFocused()
  }
  // A link to the page you are on still goes back to its top.
  await page.getByRole("link", { name: "About & Legal" }).click()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  await page.goBack()
  await expect(page).toHaveTitle("Settings // NeonSigils")

  await page.goto("/#/play/trivia")
  await expect(page).toHaveTitle("Play // NeonSigils")
  await page.getByRole("button", { name: /^Mixed \/ Chaos/ }).click()
  await expect(page).toHaveTitle("Trivia // NeonSigils")
  await expect(page.getByPlaceholder("type the sigil name…")).toBeFocused()
})

test("the skip link focuses main without changing the route", async ({ page }) => {
  await page.goto("/#/settings")
  await page.keyboard.press("Tab")
  const skip = page.getByRole("link", { name: "Skip to content" })
  await expect(skip).toBeFocused()
  await expect(skip).toBeInViewport()
  await page.keyboard.press("Enter")
  await expect(page.locator("main")).toBeFocused()
  await expect(page).toHaveURL(/#\/settings$/)
})

test("the result dialog keeps Tab inside and Escape loads the next sigil", async ({ page }) => {
  await page.goto("/#/play/trivia")
  await page.getByRole("button", { name: /^Mixed \/ Chaos/ }).click()
  const input = page.getByPlaceholder("type the sigil name…")
  for (const guess of ["zzzz not a logo", "qqqq still not"]) {
    await input.fill(guess)
    await input.press("Enter")
  }
  const verdict = page.getByRole("alertdialog")
  await expect(verdict.getByRole("button", { name: "Load Next Sigil" })).toBeFocused()

  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Tab")
    // Past the last button focus goes to the browser's own UI, reported as <body>.
    const escaped = await page.evaluate(() => {
      const el = document.activeElement
      return el !== document.body && !el?.closest("dialog")
    })
    expect(escaped).toBe(false)
  }

  await page.keyboard.press("Escape")
  await expect(verdict).toHaveCount(0)
  await expect(input).toBeFocused()
})

test("a missing page chunk reloads once, then offers a Reload button", async ({ page }) => {
  let loads = 0
  page.on("load", () => loads++)
  await page.route(/CategorySelectPage.*\.js/, (route) => route.abort())
  await page.goto("/")
  await page.getByRole("button", { name: /Trivia Mode/ }).click()
  await expect.poll(() => loads).toBe(2)
  await expect(page.getByRole("button", { name: "Reload" })).toBeVisible()
  expect(loads).toBe(2)

  // The shell survives and the next route clears the error.
  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Scores" }).click()
  await expect(page.getByRole("button", { name: "Reload" })).toHaveCount(0)
})

test("the header fits a 375px screen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await page.goto("/")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  const sound = page.getByRole("button", { name: "Sound effects" })
  await expect(sound).toHaveAttribute("aria-pressed", "false")
  await sound.click()
  await expect(sound).toHaveAttribute("aria-pressed", "true")
})
