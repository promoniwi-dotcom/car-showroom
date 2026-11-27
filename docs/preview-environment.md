# Preview environment

Cloudflare Pages Preview deployments are intentionally isolated from the production Supabase project and Workers AI.

- Pages Preview build variables VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are blank.
- Pages Preview runtime variables SUPABASE_URL, SUPABASE_ANON_KEY, AI_GATEWAY_ID, AI_MODEL, and ALLOWED_ORIGIN are blank.
- The Workers AI binding is configured only on the Production environment.
- Preview pages therefore use local mock data and cannot create production bookings, inquiries, trade-ins, or chatbot leads.
- Production variables and the AI binding are stored in Cloudflare Pages Production environment settings, not in source code.
- Local Pages Functions development should start from .dev.vars.example, whose production service variables are blank.

Do not copy production credentials into Preview or local development. If a dedicated staging Supabase project is created later, configure its values only in the Preview environment.
