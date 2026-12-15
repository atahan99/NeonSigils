/**
 * Seeded random numbers. The same string seed always gives the same sequence,
 * which keeps the Daily order and the glitched ASCII frames identical for everyone.
 */

// FNV-1a hash -> 32-bit seed from a string.
const hashSeed = (seed: string): number => {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// mulberry32: tiny, fast seeded PRNG returning floats in [0, 1).
export const createRng = (seed: string | number): (() => number) => {
  let a = typeof seed === "number" ? seed >>> 0 : hashSeed(seed)
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Fisher-Yates shuffle. Pass an rng for deterministic output, or omit for Math.random. */
export const shuffle = <T>(items: T[], rng: () => number = Math.random): T[] => {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/**
 * Seeded order where each item's rank depends only on the seed and its own id,
 * so adding an item never reorders the others (a seeded shuffle would).
 */
export const rankBySeed = <T extends { id: string }>(items: T[], seed: string): T[] =>
  items
    .map((item) => ({ item, rank: createRng(`${seed}:${item.id}`)() }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ item }) => item)
