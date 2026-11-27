# Elite Motors — Luxury Car Showroom Web Application

Bilingual (**English & Urdu RTL**) automotive showroom platform for Pakistan with PKR pricing, 200-point inspection reports, JazzCash/Easypaisa token reservations, test-drive scheduling, sell/trade-in intake, EMI amortization calculator, AI showroom concierge, and a protected Owner Admin CMS.

## Architecture

- **Frontend (`src/`)**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, `i18next`.
- **Production Edge Runtime (`worker/`)**: Single Cloudflare Worker serving static assets from `./dist` (`run_worker_first = ["/api/*"]`), Workers AI (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`) via Cloudflare AI Gateway, server-side Supabase lead logging, IP rate limiting, and payment webhook stubs.
- **Local Development & Preview (`server.ts`)**: Express backend serving `/api/*` with Vite middleware on port `3000`.
- **Database & Auth**: Supabase PostgreSQL + Auth + Storage (`car-images`, `inspection-reports`, `site-assets`, `trade-in-photos`), with full local Express fallback when Supabase env vars are omitted.

## Environment Variables

Copy `.env.example` for Vite / Express preview and `.dev.vars.example` for local `wrangler dev`:

- **Frontend (`VITE_*`)**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ADMIN_EMAIL`
- **Cloudflare Worker (`wrangler.jsonc` vars & `wrangler secret put`)**:
  - Vars: `AI_GATEWAY_ID`, `AI_MODEL`, `PUBLIC_APP_URL`, `SUPABASE_URL`
  - Secrets: `SUPABASE_SERVICE_ROLE_KEY`, `CLOUDFLARE_AI_GATEWAY_TOKEN` (optional if authenticated gateway is enabled)
- **Local Preview (`server.ts`)**: `GEMINI_API_KEY` (optional), `ADMIN_PASSCODE` (optional)

## Commands

```bash
# Install dependencies (Node >= 18)
npm install

# Run local Express + Vite dev server (http://localhost:3000)
npm run dev

# Type-check & lint
npm run lint

# Run pure-logic unit tests (EMI, formatting, chatbot fallback & link parser)
npx --yes tsx --test src/lib/logic.test.ts

# Build production bundle (./dist)
npm run build

# Test production bundle + Worker locally with Wrangler
npx wrangler dev
```

## Cloudflare Workers Deployment

Configure Cloudflare Workers Builds with:

- **Build command**: `npm run build`
- **Deploy command**: `npx wrangler deploy`
- **Node version**: `20` (configured via `.nvmrc`)
- Ensure `wrangler.jsonc` (`assets.directory = "./dist"`, `not_found_handling = "single-page-application"`, `run_worker_first = ["/api/*"]`) is committed and secrets are set in the Worker settings.
