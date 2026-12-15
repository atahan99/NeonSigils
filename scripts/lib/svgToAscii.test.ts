import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { RAMP_FULL, SOURCE_COLS, padLines } from "../../src/utils/asciiTransform"
import { svgToAsciiLines } from "./svgToAscii"

const art = async (file: string): Promise<string[]> =>
  padLines(await svgToAsciiLines(readFileSync(join(__dirname, "..", file))))

describe("svgToAsciiLines", () => {
  // Golden output: a change here means every logo's art may have shifted.
  it.each(["svg-manual/nmap.svg", "svg-thesvg/docker.svg", "svg-manual/flipperzero.svg"])(
    "renders %s unchanged",
    async (file) => {
      expect((await art(file)).join("\n")).toMatchSnapshot()
    },
  )

  it("emits a rectangle of ramp characters at the source width", async () => {
    const lines = await art("svg-thesvg/docker.svg")
    expect(SOURCE_COLS).toBe(56)
    for (const line of lines) {
      expect(line).toHaveLength(SOURCE_COLS)
      expect([...line].every((ch) => RAMP_FULL.includes(ch))).toBe(true)
    }
  })

  it("renders a pale fill as dense ink, not faint dots", async () => {
    const pale = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect x="2" y="2" width="4" height="4" fill="#ddd"/></svg>`
    const lines = await svgToAsciiLines(pale)
    expect(lines.join("")).toMatch(/[%@]/)
  })
})
