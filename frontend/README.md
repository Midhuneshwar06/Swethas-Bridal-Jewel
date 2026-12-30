# Swetha's Bridal Jewels

Luxury bridal jewelry storefront built with React, Vite, Tailwind CSS, and Supabase.

## Features

- Customer account creation and sign-in
- Google OAuth
- Admin accounts and inline jewelry management
- General jewelry collection categories
- Custom admin-created collection categories
- Cart, wishlist, and order history
- Razorpay checkout
- Dark/light mode
- Supabase Auth, database, Edge Functions, and storage

## Development

```bash
npm run dev
```

The development server runs on:

```text
http://localhost:4000/
```

## Build

```bash
npm run build
```

## Supabase

Add Supabase values to `.env`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID
```

Run Supabase migrations in SQL Editor, then deploy Edge Functions for Razorpay payment creation and verification.
