# Swetha's Bridal Jewels — Frontend

Standalone React + Vite + Tailwind CSS storefront. You can copy this `frontend/` folder anywhere and run it independently.

## Quick start

```bash
npm install
npm run dev
```

Runs at:

```text
http://localhost:4000/
```

## Scripts

- `npm run dev` — start the Vite dev server on port 4000
- `npm run build` — build production assets to `dist/`
- `npm run preview` — preview the production build locally
- `npm run lint` — run `oxlint`

## Environment variables

Copy `.env.example` to `.env` and fill in your frontend-safe values:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_WEB_CLIENT_ID
```

Never put `SUPABASE_SECRET_KEY`, `SUPABASE_ACCESS_TOKEN`, or `RAZORPAY_KEY_SECRET` in `frontend/.env`.

If `.env` values are omitted, the app runs in local demo mode using `localStorage`.

## Deploy standalone (Vercel)

This folder includes its own `vercel.json`, so you can deploy `frontend/` directly as a standalone Vite project.
