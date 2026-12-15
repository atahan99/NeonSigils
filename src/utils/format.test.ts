import { describe, expect, it } from "vitest"
import { formatAccuracy, formatDuration } from "./format"

describe("formatDuration", () => {
  it("pads seconds to two digits", () => {
    expect(formatDuration(65)).toBe("1:05")
    expect(formatDuration(65, true)).toBe("1:05")
    expect(formatDuration(600)).toBe("10:00")
    expect(formatDuration(0)).toBe("0:00")
  })

  it("rounds or floors fractional seconds", () => {
    expect(formatDuration(59.6)).toBe("1:00")
    expect(formatDuration(59.6, true)).toBe("0:59")
  })
})

describe("formatAccuracy", () => {
  it("shows a 0..1 fraction as a percent", () => {
    expect(formatAccuracy(0.67)).toBe("67%")
    expect(formatAccuracy(1)).toBe("100%")
  })
})
