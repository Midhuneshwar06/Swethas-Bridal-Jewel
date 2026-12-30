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
