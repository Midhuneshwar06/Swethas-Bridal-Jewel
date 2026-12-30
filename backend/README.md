# Supabase Backend

Supabase database migrations and Edge Functions are stored here.

## Structure

- `supabase/migrations/` - database schema, RLS policies, storage bucket/policies, and Razorpay payment columns
- `supabase/functions/create-razorpay-order/` - server-side Razorpay order creation
- `supabase/functions/verify-razorpay-payment/` - signature verification and paid order creation

## Supabase secrets

Set these as Supabase Edge Function secrets:

```text
RAZORPAY_KEY_ID
RAZORPAY_KEY_SECRET
```

The Supabase project URL and publishable key remain frontend environment variables.

## Backend environment file

Create `backend/.env` with backend-only values:

```env
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY=YOUR_SECRET_KEY
SUPABASE_JWKS_URL=https://YOUR_PROJECT.supabase.co/auth/v1/.well-known/jwks.json
RAZORPAY_KEY_ID=rzp_test_YOUR_KEY_ID
RAZORPAY_KEY_SECRET=YOUR_RAZORPAY_KEY_SECRET
```

Never place `SUPABASE_SECRET_KEY` or `RAZORPAY_KEY_SECRET` in `frontend/.env`.
