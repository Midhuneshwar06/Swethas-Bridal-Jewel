# Swetha's Bridal Jewels

A modern bridal jewelry e-commerce storefront and admin dashboard built with **React**, **Vite**, **Tailwind CSS**, **Supabase**, and **Razorpay**.

Styled in a **Metallic Gold & Cardinal** palette with full light/dark mode support, the repository is organized into **two standalone folders** (`frontend/` and `backend/`) that can be worked on, copied, or deployed independently.

---

## Features

### Storefront
- **Editorial bridal showcase** with Metallic Gold & Cardinal theming and light/dark mode toggle
- **Dynamic hamburger categories drawer** synced with admin-managed categories (automatically hidden when no categories exist)
- **Catalog browsing** with category filtering, sorting (Featured, Top rated, Price low/high), and detailed product modals
- **Shopping bag & wishlist** persisted to Supabase (with `localStorage` fallback in demo mode)
- **Authentication** via Email/Password and Google Sign-In (`@supabase/supabase-js`)
- **Razorpay Checkout** with server-side order creation and HMAC-SHA256 payment signature verification
- **Customer order history** modal showing order status, items, and totals

### Admin Dashboard
- **Lazy-loaded admin panel** accessible only to accounts with the `admin` role
- **Overview KPIs** for Total Orders, Total Revenue, Users & Customers, and Catalog Pieces
- **Orders & Customers management** with live search, refresh control, payment/order status badges, role badges (`admin` / `customer`), and `All` / `Customers` / `Admins` filters
- **Product management** with direct image upload to Supabase Storage (`product-images`) and automatic image removal on product deletion
- **Category management** synced to Supabase with immediate updates across the admin category dropdown, hamburger menu, and collection filter pills (reassigning affected products to `Uncategorized` on delete)

### Performance
- Route/panel code-splitting via `React.lazy()` and `<Suspense>` for `AdminDashboard` and `AuthModal`
- Vendor chunking via Vite 8 / Rolldown (`react-vendor`, `supabase-vendor`, `icons-vendor`)

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 8 (Rolldown), Tailwind CSS v4, `lucide-react` |
| Linting | `oxlint` |
| Backend | Supabase (PostgreSQL, Row-Level Security, Auth, Storage, Edge Functions) |
| Payments | Razorpay Checkout & REST API |
| Deployment | Vercel |

---

## Project Structure

```text
.
├── frontend/                              # Standalone React + Vite storefront
│   ├── public/                            # Static assets (favicon, icons)
│   ├── scripts/dev.mjs                    # Local dev server launcher (port 4000)
│   ├── src/
│   │   ├── main.jsx                       # Application entry point
│   │   ├── BridalJewelsApp.jsx            # Main storefront, header drawer, cart & checkout
│   │   ├── AdminDashboard.jsx             # Lazy-loaded admin panel (orders, users, catalog)
│   │   ├── AuthModal.jsx                  # Lazy-loaded Sign In / Sign Up & Google modal
│   │   ├── authService.js                 # Supabase Auth + demo-mode helpers
│   │   ├── productService.js              # Products, categories & Storage upload/cleanup
│   │   ├── storeService.js                # Cart, wishlist, orders & admin profile queries
│   │   ├── supabaseClient.js              # Supabase client initialization
│   │   ├── index.css                      # Tailwind entry, theme tokens & metallic gold styles
│   │   └── LegacyBridalApp.jsx            # Archived previous storefront component (unused)
│   ├── .env.example                       # Frontend environment template
│   ├── .gitignore                         # Standalone ignore rules
│   ├── package.json
│   ├── vercel.json                        # Standalone Vercel deployment config
│   └── vite.config.js                     # Vite + Tailwind + Rolldown code splitting
├── backend/                               # Standalone Supabase backend
│   ├── supabase/
│   │   ├── functions/
│   │   │   ├── create-razorpay-order/     # Server-side Razorpay order creation
│   │   │   └── verify-razorpay-payment/   # Signature verification & paid order recording
│   │   └── migrations/
│   │       ├── 001_marketplace_backend.sql
│   │       ├── 002_razorpay_payments.sql
│   │       ├── 003_product_images_storage.sql
│   │       ├── 004_categories.sql
│   │       └── 005_admin_orders.sql
│   ├── .env.example                       # Backend environment template
│   ├── .gitignore                         # Standalone ignore rules
│   └── package.json                       # Supabase CLI helper scripts
├── package.json                           # Root convenience scripts
└── vercel.json                            # Monorepo Vercel deployment config
```

---

## Getting Started

### Prerequisites
- **Node.js** 20+ and **npm**
- A **Supabase** project (optional — the frontend falls back to browser `localStorage` demo mode when Supabase env vars are omitted)
- A **Razorpay** account for live/test payment checkout
- **Docker** (only if running the local Supabase stack or serving Edge Functions locally)

### 1. Run the Frontend

You can run the frontend directly inside `frontend/` (or copy the `frontend/` folder anywhere and run it standalone):

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The storefront runs at:

```text
http://localhost:4000/
```

Or run it from the repository root:

```bash
npm run dev
```

### 2. Configure the Backend (Supabase)

Inside `backend/`:

```bash
cd backend
cp .env.example .env
```

Push migrations and deploy Edge Functions to your linked Supabase project:

```bash
npm run db:push
npm run functions:deploy
```

Set Edge Function secrets in Supabase:

```bash
npx supabase@latest secrets set RAZORPAY_KEY_ID=YOUR_KEY_ID RAZORPAY_KEY_SECRET=YOUR_KEY_SECRET
```

---

## Environment Variables

### Frontend (`frontend/.env`)

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_WEB_CLIENT_ID
```

### Backend (`backend/.env`)

```env
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY=YOUR_SECRET_KEY
SUPABASE_JWKS_URL=https://YOUR_PROJECT.supabase.co/auth/v1/.well-known/jwks.json
RAZORPAY_KEY_ID=rzp_test_YOUR_KEY_ID
RAZORPAY_KEY_SECRET=YOUR_RAZORPAY_KEY_SECRET
```

> **Security:** Never commit `.env` files, and never place `SUPABASE_SECRET_KEY`, `SUPABASE_ACCESS_TOKEN`, or `RAZORPAY_KEY_SECRET` inside `frontend/.env`.

---

## Database Migrations

| Migration | Description |
| --- | --- |
| `001_marketplace_backend.sql` | Core tables (`profiles`, `products`, `cart_items`, `wishlists`, `orders`), RLS policies, and auth triggers |
| `002_razorpay_payments.sql` | Razorpay payment columns, default pending status, and unique payment ID index |
| `003_product_images_storage.sql` | Public `product-images` Storage bucket and admin-only write/delete policies |
| `004_categories.sql` | `categories` table with case-insensitive uniqueness, RLS policies, seed data, and admin product update policy |
| `005_admin_orders.sql` | `orders.customer_name`, `profiles.email`, `is_admin()` helper, admin read policies, auth backfill, and hardened RPC grants |

---

## Available Scripts

### Root
| Command | Description |
| --- | --- |
| `npm run dev` | Start the frontend dev server |
| `npm run build` | Build the frontend production bundle to `frontend/dist/` |
| `npm run lint` | Run `oxlint` on `frontend/` |
| `npm run preview` | Preview the frontend production build |

### Backend (`backend/`)
| Command | Description |
| --- | --- |
| `npm run migrations:list` | List local and applied Supabase migrations |
| `npm run db:push` | Apply pending migrations to the linked project |
| `npm run functions:deploy` | Deploy both Razorpay Edge Functions |
| `npm run functions:serve` | Serve Edge Functions locally (requires Docker) |
| `npm run start` / `stop` / `status` | Manage the local Supabase stack (requires Docker) |

---

## Deployment

- **Monorepo (Vercel):** Deploy the repository root directly. The root [vercel.json](vercel.json) runs `npm --prefix frontend install`, builds `frontend/`, and serves `frontend/dist`.
- **Standalone Frontend (Vercel):** Copy or connect `frontend/` as its own project. [frontend/vercel.json](frontend/vercel.json) handles the build and SPA rewrites automatically.

---

## Production Checklist

Before launching to real customers:
- Enable **Confirm email** (`mailer_autoconfirm: false`) in Supabase Auth and configure a custom SMTP provider.
- Enable **Leaked Password Protection** under **Supabase Dashboard → Authentication → Settings**.
- Configure live Razorpay keys as Supabase Edge Function secrets.
- Revoke or remove any temporary `SUPABASE_ACCESS_TOKEN` from `backend/.env`.

---

## Store Contact

**Swetha's Bridal Jewels**  
41, Subbarayan Nagar, Jagir Ammapalayam  
Salem, 636302, Tamil Nadu, India  
Phone: [+91 99629 88118](tel:+919962988118) · [Instagram](https://www.instagram.com/swethas_bridal_jewels/)
