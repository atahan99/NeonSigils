# Hand-drawn SVGs

`scripts/fetch-icons.ts` reads `<slug>.svg` from this folder when a logo's
`sourceCandidates` list reaches a `{ provider: "manual", slug: "<slug>" }`
entry. Each logo lists its own candidates in order (`theSVG`, `simpleicons`,
`dashboard-icons`, `selfhst`, `manual`), so a logo only lands here when it has
no earlier candidate or none of them has the brand.

## Adding one

1. Find the logo's entry in its category file under `src/data/logos/`
   (`security.ts`, `selfhosting.ts` or `general.ts`) and make sure its last
   `sourceCandidates` entry is `{ provider: "manual", slug: "<slug>" }`.
2. Save the drawing as `scripts/svg-manual/<slug>.svg`.
3. Keep it to one colour: solid black fills or thick strokes on a transparent
   background. Bold shapes turn into much more readable ASCII than thin
   outlines. A `viewBox="0 0 24 24"` matches most of the other sources.
4. Draw it yourself. Do not copy a brand's official artwork if its licence
   forbids derivatives.
5. Run `npm run assets` to regenerate `src/data/logos.generated.ts`, then
   check the art with `npm run dev`.
