# KiviCo

Practical tools and services for [kivimagi.com](https://kivimagi.com).

The home page is a KiviCo hub. Instant vectorizing lives at [`/vectorize`](https://kivimagi.com/vectorize): customers upload a raster graphic, preview traced vector paths, pay a flat $9, and download SVG, PDF, EPS, and high-res PNG. LunchVotes lives at [`/lunchvotes`](https://kivimagi.com/lunchvotes). Consulting inquiries go to [`/#consulting`](https://kivimagi.com/#consulting).

## Edit copy and pricing

All public copy, the $9 flat rate, and upload limits live in [`config/site.ts`](config/site.ts).

## Local run

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

Local preview includes demo sign-in buttons. Those buttons are disabled after publish.

Local preview uses demo checkout when `STRIPE_SECRET_KEY` is unset. After publish, downloads stay locked until Stripe is connected and the customer pays. Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` for live Stripe Checkout. Point the webhook at `/api/webhooks/stripe`.

After publish on Grok Build, `/admin` opens for the signed-in app owner. A signed-in customer whose email is listed in `ADMIN_EMAILS` can also open `/admin`. Customer signup never grants admin access by itself.

Admins can inspect any job in `/admin`, including unpaid traces, and download SVG, PDF, EPS, and PNG. Signed-in admins can also trace graphics in the vectorizing tool at `/vectorize` and download those formats in Admin Test Mode without Stripe checkout. Regular customers still pay before raw files unlock. `/dashboard` redirects to `/vectorize` so older portal links keep working.

## Render

The repository includes a `Dockerfile` and `render.yaml` for `https://kivimagi.com`. Mount a persistent disk at `/var/data` and set `DATA_DIR=/var/data` so the SQLite database and job files stay on that disk.

Set these environment variables:

- `APP_URL` — public site URL, for example `https://kivimagi.com`. Google OAuth and Stripe Checkout redirects use this value.
- `SESSION_SECRET` — random secret used to hash session tokens.
- `ADMIN_EMAILS` — comma-separated owner emails that can open `/admin` on Render.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` — Google OAuth web client.
- `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` — live Stripe Checkout.
- `DATA_DIR` — `/var/data` on Render.
- `BREVO_API_KEY` — Brevo API key for the LunchVotes contact form at `/lunchvotes`.

Google authorized redirect URI for the live domain:

`https://kivimagi.com/api/auth/google/callback`

Stripe webhook:

`https://kivimagi.com/api/webhooks/stripe`

Customers can also use Continue with Google. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` from a Google Cloud OAuth web client. Add this authorized redirect URI:

`https://kivico.apps.grok.bot/api/auth/google/callback`

For local preview, also add `http://127.0.0.1:3000/api/auth/google/callback` and `http://localhost:3000/api/auth/google/callback`. Until those values are set, the Google button stays visible and unavailable.

## What the engine does

Uploads are decoded with Sharp, optionally background-cleaned, then traced with VTracer into real SVG `<path>` elements. PDF, EPS, and PNG files are generated from those paths.

## LunchVotes

Group lunch voting lives at [`/lunchvotes`](https://kivimagi.com/lunchvotes) on the same Render service. Advertise details are at `/lunchvotes/advertise`. Crew data is stored at `DATA_DIR/lunchvotes/storage.json`, separate from the KiviCo SQLite database and job files.
