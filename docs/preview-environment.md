# Preview environment

Cloudflare Pages preview deployments are intentionally isolated from the production Supabase project.

- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are blank in the Pages Preview environment.
- The Wrangler `env.preview.vars` block blanks the server-side Supabase and AI Gateway variables.
- Preview pages therefore use local mock data and cannot create production bookings, inquiries, trade-ins, or chatbot leads.
- Production uses the configured Supabase project and Workers AI binding.

Do not copy production credentials into Preview. If a dedicated staging Supabase project is created later, configure its values only in the Preview environment.
