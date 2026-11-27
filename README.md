# Elite Motors — Luxury Car Showroom Web Application

Bilingual (**English & Urdu RTL**) automotive showroom platform for Pakistan with PKR pricing, 200-point inspection reports, JazzCash/Easypaisa manual token reservations, test-drive scheduling, sell/trade-in intake, EMI calculator, AI showroom concierge, and a protected Owner Admin CMS.

## Architecture

- **Frontend (src/)**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, and route-level lazy loading.
- **Cloudflare Pages**: Hosts the static Vite build from dist/.
- **Pages Functions (functions/api/[[path]].ts)**: Routes /api/chat to the existing Workers AI handler and /api/payments/* to the payment adapter. public/_routes.json ensures only API paths invoke Functions.
- **Workers AI**: Uses the Cloudflare AI binding with AI Gateway elite-motors-gw and model @cf/zai-org/glm-4.7-flash.
- **Database & Auth**: Supabase PostgreSQL + Auth + Storage. Public browser access uses only the Supabase publishable/anon key; RLS protects all application tables.
- **Local Development**: Express + Vite fallback in server.ts on port 3000.

## Environment Variables

- **Frontend build variables**: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY. These are public browser configuration values, not service-role secrets.
- **Pages Functions variables** (configured in Cloudflare Pages Settings → Variables and Secrets):
  - SUPABASE_URL
  - SUPABASE_ANON_KEY
  - AI_GATEWAY_ID
  - AI_MODEL
  - ALLOWED_ORIGIN
- **Optional hardening**: TURNSTILE_SECRET_KEY (Turnstile is not enabled until the widget and frontend token flow are configured).
- **Future automated payment integration**: JazzCash/Easypaisa merchant credentials are not required for the current manual wallet-transfer flow. Add provider secrets only when the merchant callback integration is implemented.
- **Never expose** a Supabase service-role key or payment merchant secret in any VITE_ variable or browser bundle.

The first Owner Admin email is stored in the private schema's admin_bootstrap table. It is intentionally not a frontend environment variable.

## Commands

```bash
# Install dependencies (Node.js 22+)
npm ci

# Run local Express + Vite development server
npm run dev

# Type-check
npm run lint

# Run unit tests
npm test

# Build production bundle (./dist)
npm run build

# Prepare local Pages Functions variables (all production credentials stay blank)
cp .dev.vars.example .dev.vars

# Run the Pages build and Functions locally
npx wrangler pages dev dist
```

## Cloudflare Pages Deployment

The GitHub integration deploys the main branch to production and other branches to preview:

- **Build command**: npm run build
- **Build output**: dist
- **Node.js**: 22 (pinned by .nvmrc and NODE_VERSION)
- **Wrangler config**: wrangler.jsonc sets pages_build_output_dir and compatibility settings. The Workers AI binding is attached to the Cloudflare Pages Production environment.
- **Preview isolation**: Preview builds deliberately keep Supabase, frontend database, and AI runtime variables blank and use mock data. They cannot write to the production database.
- **Production**: Uses the configured Supabase project and Workers AI binding after the PR is merged.

Do not use npx wrangler deploy for this Pages project; deploys are managed by the Cloudflare Pages Git integration.
