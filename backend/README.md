# Swetha's Bridal Jewels — Backend

Standalone Supabase backend (database migrations, RLS policies, Storage policies, and Razorpay Edge Functions). You can copy this `backend/` folder anywhere and work on it independently.

## Structure

- `supabase/migrations/` — database schema, RLS policies, storage bucket, categories, and admin order/profile policies
- `supabase/functions/create-razorpay-order/` — server-side Razorpay order creation
- `supabase/functions/verify-razorpay-payment/` — payment signature verification and paid order creation

## Environment variables

Copy `.env.example` to `.env` and fill in backend-only values:

```env
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY=YOUR_SECRET_KEY
SUPABASE_JWKS_URL=https://YOUR_PROJECT.supabase.co/auth/v1/.well-known/jwks.json
RAZORPAY_KEY_ID=rzp_test_YOUR_KEY_ID
RAZORPAY_KEY_SECRET=YOUR_RAZORPAY_KEY_SECRET
```

Never place `SUPABASE_SECRET_KEY`, `SUPABASE_ACCESS_TOKEN`, or `RAZORPAY_KEY_SECRET` in `frontend/.env`.

## Supabase Edge Function secrets

```bash
npx supabase@latest secrets set RAZORPAY_KEY_ID=YOUR_KEY_ID RAZORPAY_KEY_SECRET=YOUR_KEY_SECRET
```

## Scripts

Run inside `backend/` (uses `npx supabase@latest`, no `npm install` needed):

- `npm run migrations:list` — check applied vs local migrations
- `npm run db:push` — push pending migrations to the linked Supabase project
- `npm run functions:serve` — serve Edge Functions locally (requires Docker)
- `npm run functions:deploy` — deploy both Razorpay Edge Functions
- `npm run start` / `npm run stop` / `npm run status` — manage local Supabase stack (requires Docker)
