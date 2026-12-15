import type { LogoSource } from "../types/logo"
import { SECURITY_SOURCES } from "./logos/security"
import { SELFHOSTING_SOURCES } from "./logos/selfhosting"
import { GENERAL_SOURCES } from "./logos/general"

/**
 * Aggregated build-time source metadata for every logo, grouped by category
 * file so the dataset can grow (~100 per category) without one giant file.
 * Each entry's `sourceCandidates` is an ordered fallback chain resolved by
 * scripts/fetch-icons.ts:
 *   theSVG override -> simpleicons -> dashboard-icons -> selfhst -> manual
 *
 * The deployed game never touches these at runtime; it only reads the
 * generated ASCII in src/data/logos.generated.ts.
 */

// Ids are unique (checked by scripts/validate-logo-data.ts). An entry keeps the
// slot of its brand's first listing because the Daily shuffle depends on this
// order, so a file can hold a few entries of another category.
export const LOGO_SOURCES: LogoSource[] = [
  ...SECURITY_SOURCES,
  ...SELFHOSTING_SOURCES,
  ...GENERAL_SOURCES,
]
