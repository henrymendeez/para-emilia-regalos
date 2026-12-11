# Para Emilia, lista de regalos (demo)

Redesign of the original registry (regalos.bodafatimayhenry.online) as an Estudio Plavi portfolio case study:
a phone-first app with mocked reservations. Astro 7 + GSAP. Static output; nothing leaves the device.

- `npm run dev` – local dev server
- `npm run build` – static build into `dist/`
- `node scripts/shots.mjs [url] [outDir]` – Playwright captures (desktop stage and phone)
- `node scripts/rec.mjs [outDir]` – phone-size walkthrough video

Gift data: `src/data/gifts.ts` (captured 2026-12-11; some prices are estimates, see the file).
Illustrations in `src/illustrations/` come from the original site.
