# Para Emilia: gift registry (portfolio copy)

A faithful copy of the gift registry Henry and Fátima made for Emilia's arrival
(originally at regalos.bodafatimayhenry.online). The original source is gone, so
this repo serves the original compiled app unchanged, with the same 50 products,
images, fonts, layout and interactions.

What differs from the original, and only this:

- **Demo backend.** `worker/index.js` answers the two API calls the app makes.
  `GET /api/family/gifts` returns a snapshot of the list (`site/api/family/gifts`).
  `POST /api/reservation-requests` sends nothing to anyone: it confirms, plays the
  celebration, and remembers the visitor's reservation in a cookie on their own
  browser for a day, so the progress bar moves for them only.
- **No guest data.** The snapshot holds products and reserved/available status only.
- **Staging is noindex** (`site/_headers`).

## Run and deploy

```sh
npm install
npm run dev      # wrangler dev, http://localhost:8787
npm run deploy   # wrangler deploy (Workers Builds does this on push to main)
```

Hosted on Cloudflare Workers at https://regalos.estudioplavi.com (staging).
The earlier Astro redesign is kept on the `redesign-concept` branch.

Deploys: Cloudflare Workers Builds runs `npm run build` then `npx wrangler deploy` on every push to main. If a push does not deploy, check that the Worker still shows the GitHub repo as connected (Settings, Builds).
