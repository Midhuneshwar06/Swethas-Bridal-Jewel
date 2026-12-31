# Swetha's Bridal Jewels

This workspace contains two **fully standalone** folders that can be copied and run independently:

- `frontend/` — React + Vite storefront (has its own `package.json`, `package-lock.json`, `node_modules/`, `.env`, `.gitignore`, and `vercel.json`)
- `backend/` — Supabase migrations, RLS/storage policies, and Edge Functions (has its own `package.json`, `.env`, and `.gitignore`)

## Run separately (recommended)

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Runs at `http://localhost:4000/`.

### Backend (Supabase)
```bash
cd backend
npm run db:push
npm run functions:deploy
```

## Run from root (convenience)

```bash
npm run dev
npm run build
npm run lint
```

## Deployment

- **Monorepo (Vercel):** root `vercel.json` builds `frontend/` and serves `frontend/dist`.
- **Standalone frontend (Vercel):** deploy the copied `frontend/` folder directly using `frontend/vercel.json`.
