# DAYFORGE

**Your Life. Your System. Your Progress.**

DAYFORGE is a complete, full-stack MERN personal productivity and self-development platform with per-user AES-256-GCM encrypted xAI Grok integration (`https://api.x.ai/v1/responses`), deterministic analytics, habit tracking, goal & project management, focus sessions, journaling, structured reviews, and tasteful gamification.

## Architecture Overview

- **Frontend (`frontend/`)**: React 18 + Vite + Tailwind CSS + React Router DOM + Axios + Recharts + Lucide React + Framer Motion + Zod. Refined neutral dark/light palette inspired by Linear, Notion, and Height.
- **Backend (`backend/`)**: Node.js (ESM) + Express.js + MongoDB Atlas (Mongoose) + HTTP-only JWT cookies + Double-submit CSRF protection + Helmet + Express Rate Limit + Zod validation. Includes both a traditional `server.js` entrypoint (Render/Railway) and a Vercel Serverless entrypoint (`api/index.js` + `vercel.json`).
- **AI Integration (`backend/services/ai/`)**: Backend-only xAI Responses API (`POST https://api.x.ai/v1/responses`) with `grok-4.7` as default configurable model, structured JSON Schema outputs, per-user AES-256-GCM encrypted API key storage (`AICredential` collection separate from `User`), privacy toggles for journals/notes, usage tracking (`AIUsage`), and TTL response caching.

## Local Development Setup

### 1. Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your MONGODB_URI, JWT_SECRET, and 32-byte hex APP_ENCRYPTION_KEY:
# node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npm install
npm run dev
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. Register an account, complete onboarding, and start using DAYFORGE immediately. All productivity features work without an AI key; add your xAI Grok API key in **Settings → AI Integration** to activate Grok coaching, AI weekly/monthly reviews, AI tomorrow planning, and natural-language task capture.

## Testing

```bash
# Backend unit tests
cd backend && npm run test:unit

# Backend end-to-end API integration tests (Vitest + Supertest + MongoDB Memory Server)
cd backend && npm test

# Frontend unit tests & production build
cd frontend && npm test && npm run build
```

## Production Deployment on Vercel + MongoDB Atlas

You can deploy **both** the backend and frontend directly on Vercel (two Vercel projects linked to the same GitHub repository):

### Step 1 — MongoDB Atlas
1. Create a cluster on MongoDB Atlas and whitelist `0.0.0.0/0` (required for Vercel serverless IPs) with a strong database user password.
2. Copy your `mongodb+srv://...` connection string.

### Step 2 — Deploy Backend on Vercel
1. Import `https://github.com/sai-subhash-9/DayForge` in Vercel.
2. Set **Root Directory** to `backend`. (`backend/vercel.json` and `backend/api/index.js` are preconfigured.)
3. Add Environment Variables:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-atlas-connection-string>`
   - `JWT_SECRET=<64-byte-hex-secret>`
   - `APP_ENCRYPTION_KEY=<32-byte-hex-key>`
   - `FRONTEND_ORIGIN=https://<your-frontend-vercel-domain>`
   - `COOKIE_SECURE=true`
   - `COOKIE_SAME_SITE=none`
   - `DEFAULT_AI_MODEL=grok-4.7`
4. Deploy and verify `https://<your-backend-vercel-domain>/api/health` returns `{"success":true,"status":"healthy"}`.

### Step 3 — Deploy Frontend on Vercel
1. Import the same repository again in Vercel.
2. Set **Root Directory** to `frontend` (Framework: `Vite`; `frontend/vercel.json` handles SPA rewrites).
3. Add Environment Variable:
   - `VITE_API_BASE_URL=https://<your-backend-vercel-domain>/api`
4. Deploy, then copy your live frontend URL back into the backend's `FRONTEND_ORIGIN` env var and redeploy backend once so CORS + cookies align.

### Step 4 — Connect Grok AI
Log in to your deployed DAYFORGE app → **Settings → AI Integration** → paste your xAI Grok API key. It is validated against xAI, encrypted with AES-256-GCM using `APP_ENCRYPTION_KEY`, and stored per-account in MongoDB Atlas.

*(Alternative: `backend/` also deploys cleanly to Render or Railway using `npm install` + `npm start`.)*
