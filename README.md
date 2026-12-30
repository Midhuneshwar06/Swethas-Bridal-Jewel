# Swetha's Bridal Jewels

This workspace is split into:

- `frontend/` - React/Vite storefront
- `backend/` - Supabase migrations, Storage policies, and Edge Functions

## Local development

```bash
npm run dev
```

The frontend runs at:

```text
http://localhost:4000/
```

## Build

```bash
npm run build
```

## Backend

Supabase files are in `backend/supabase/`:

- `migrations/` - database schema and payment/storage migrations
- `functions/` - Razorpay order and verification Edge Functions

Frontend-safe Supabase values belong in `frontend/.env`.

Backend-only Supabase and Razorpay secrets belong in `backend/.env`.

## Vercel

The root `vercel.json` builds the frontend from `frontend/` and serves `frontend/dist`.
