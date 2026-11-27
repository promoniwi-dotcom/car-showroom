# 06_Implementation_Plan.md — Elite Motors: Implementation Plan (for Google AI Studio)

> This is an **internal execution plan for AI Studio**. Build the whole website in one run when the user sends only: `Follow the plan`. Do not wait for phase-wise prompts.
> Read all 7 files plus the attached UI code bundles (the Drive Zip `EliteMotors_UI_Stitch.zip` content, supplied as `UI_Code_0..4.txt` because AI Studio cannot attach ZIPs) first. `04_UI_UX_Design_Brief.md` (Zip = UI source of truth) is the highest authority for visuals. `05_Backend_Schema.md` is the highest authority for table/column names.

---

## 0. Ground Rules (apply to every phase)

1. **Do not design a new UI.** Convert the Zip's HTML to React + TypeScript components (see `02_TRD.md` Section 4). Layout, colors, typography, spacing, radius, icons stay identical.
2. **Do not create a Supabase project, tables or keys.** Write Supabase-ready code (services, types, RPC calls) using the exact names in `05_Backend_Schema.md`. A real database is created later by ChatGPT.
3. No hardcoded secrets. Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the frontend; list all variables in `.env.example` (`02_TRD.md` Section 11).
4. Dev-only mock fallback: if the Supabase env vars are missing **and** `import.meta.env.DEV` is true, `src/services/*` serve sample data from `src/mocks/` (taken from the Zip's sample content: the 9-10 cars, FAQs, testimonials, bookings, etc.) so every screen is visible in AI Studio preview. In production builds the mocks must be unreachable (tree-shaken); missing env shows a clear error banner.
5. Page/route/component names follow `03_App_Flow.md` and `04` Section 5. Table/column/enum names follow `05`.
6. Cloudflare-ready (Workers with static assets): `npm run build` to `dist`, `wrangler.jsonc` with `assets.directory = ./dist`, `not_found_handling = single-page-application`, `run_worker_first = ["/api/*"]` (no `public/_redirects`, no `functions/` folder), `package-lock.json` present, **no** `bun.lock`/`bun.lockb`, root `.npmrc` = `legacy-peer-deps=true`, `.nvmrc` = `20`.
7. Everything works in English + Urdu (RTL) on public pages; admin is English only.

## 1. Build Order (one continuous run)

### Phase A: Project foundation
- Vite + React 18 + TypeScript project; install: `react-router-dom`, `@supabase/supabase-js`, `@tanstack/react-query`, `react-hook-form`, `zod`, `@hookform/resolvers`, `i18next`, `react-i18next`, `date-fns`, `tailwindcss@3.4`, `postcss`, `autoprefixer`, `@tailwindcss/forms`, `@tailwindcss/container-queries`.
- Config files, `.npmrc`, `.nvmrc`, `.env.example`, `wrangler.jsonc`, `.dev.vars.example`, `index.html` (Google Fonts: Playfair Display, Inter, Noto Nastaliq Urdu, Noto Naskh Arabic, Material Symbols Outlined).
- `tailwind.config.ts` with the tokens from `04` Section 2 (colors, fontFamily, fontSize scale, spacing, borderRadius, boxShadow, transition timings).
- `src/types/database.ts`, `src/lib/*` (supabase client with env guard, `formatPKR`, `phone` normalizer to `+92XXXXXXXXXX`, `slug`, `emi`).

### Phase B: UI Zip conversion base (design system and layouts)
- Extract UI primitives from the Zip markup: Button, Input, Select, Textarea, Checkbox, Toggle, Badge, Card, Tabs, Accordion, Modal, Drawer, Toast, Skeleton, EmptyState, Pagination, Stepper.
- Build `PublicLayout` (Header, Footer, MobileMenu, MobileActionBar, FloatingWidgets), `CheckoutLayout`, and `AdminLayout` (sidebar, top bar, mobile drawer matching `admin_dashboard_mobile_drawer_open`).
- i18n setup (`en.json`, `ur.json`), `useLanguage` (persist, `<html lang dir>`), RTL handling per `04` Section 7.
- `useSiteSettings` (reads `site_settings`; drives phone/WhatsApp/email/address/hours everywhere).
- Router (`routes.tsx`) with all routes from `03_App_Flow.md`, lazy admin routes, `RequireAdmin` guard, `NotFound`.

### Phase C: Data layer (Supabase-ready services)
- `carsService` (list with filters/sort/pagination, by slug, featured, latest, similar, ids for wishlist/compare, view increment via RPC), `contentService` (banners, testimonials, team), `faqService`, `settingsService`, `inquiriesService`, `testDrivesService`, `tokenPaymentsService` / `paymentService`, `tradeInService`, `chatService`, `authService`, `storageService`, `adminService` (all admin CRUD + dashboard stats RPC + CSV export helpers).
- React Query hooks with sensible cache/invalidations; consistent error handling (`ServiceError`), loading/empty/error UI.

### Phase D: Public pages (convert each Zip screen, mobile + desktop in one component)
Build in this order, each fully wired per `03_App_Flow.md`:
1. `Home` (search to `/cars`, featured, body-type tiles, testimonials, CTA)
2. `CarListing` (URL-param filters, sort, pagination, filter bottom sheet on mobile, empty state)
3. `CarDetail` (gallery with tabs/fullscreen, tabs, action card, quick inquiry, similar, recently viewed, EMI estimate)
4. `CompareCars`, `Wishlist` (`useCompare`, `useWishlist`, share links)
5. `TestDriveBooking`
6. `BookingTokenPayment` (3-step stepper, wallet selection, waiting state) and `BookingConfirmation` (Success/Pending/Failed from stored status, polling)
7. `SellYourCar` (photo upload to `trade-in-photos`, `submit_trade_in`)
8. `EmiCalculator` (live calc, donut, amortization table)
9. `AboutUs`, `ContactUs`, `Faq`, `PrivacyPolicyTerms`
10. `ChatBubble` + `ChatPanel` with `chatService` Stage 1 (guided flows, car suggestions, FAQ matching, lead capture, EN/UR toggle) per `02_TRD.md` Section 9

### Phase E: Admin panel
1. `AdminLogin` (+ forgot password), `authService`, guard.
2. `AdminDashboard` (stat cards, 3 charts in inline SVG, lists).
3. `AdminCarsManagement` (filters, bulk actions, confirm modal) and `AdminAddEditCar` (sections, validation, `ImageUploader` with progress/reorder/cover, inspection PDF, Save Draft/Publish).
4. `AdminInquiriesLeads` (tabs, filters, drawer, notes, CSV export).
5. `AdminTestDriveBookings` (list + calendar, actions).
6. `AdminTokenPayments` (summary, drawer, Verify/Reject/Refund/Reserve Car, CSV export).
7. `AdminTradeInRequests` (photos via signed URLs, Send Offer).
8. `AdminChatbotKnowledge` (FAQ CRUD EN/UR, assistant settings, chat leads viewer).
9. `AdminSiteSettings` (all tabs, banners, payment accounts, social/SEO, password change; invalidates settings cache).

### Phase F: Cloudflare Worker (`/worker`), chatbot endpoint and stubs
- Create `wrangler.jsonc` and the `worker/` code **exactly as specified in `07_AI_Workers.md`**: `worker/index.ts` (routing: `/api/chat`, `/api/payments/*`, everything else to `env.ASSETS.fetch`), `types.ts`, `chat.ts`, `prompt.ts`, `tools.ts`, `supabase.ts`, `security.ts`, `payments.ts`.
- Implement `POST /api/chat` fully (system prompt, tools `search_cars` / `calculate_emi` / `save_lead`, model call through AI Gateway, response contract, security checks). Use only the Supabase **anon key** and RPC `submit_chat_lead`.
- `worker/payments.ts`: `POST /api/payments/initiate` and `POST /api/payments/callback` are stubs returning `501 Not Configured` JSON. Do not add provider keys or SDKs.
- Frontend `chatService.sendMessage` calls `/api/chat` and follows the response/fallback rules in `07_AI_Workers.md` Section 8; the Stage 1 fallback (FAQ + guided flow + lead form) must keep working when `/api/chat` is unavailable (for example in the AI Studio preview, where the Worker does not run).
- Add `.dev.vars.example` (names only) and document `npx wrangler dev` testing in the README.

### Phase G: Polish
- Loading skeletons, empty and error states on every data screen; toasts; focus management for drawers/modals/chat.
- Accessibility pass per `04` Section 9; `prefers-reduced-motion`.
- SEO: per-page `<title>`/meta (react-helmet-async or a tiny head manager), Open Graph for car pages, `robots.txt`, `sitemap` placeholder note in README.
- Performance: lazy images, code-splitting, aspect-ratio boxes.
- README with setup, env vars, scripts, folder structure, and the Cloudflare build settings.

### Phase H: QA (before finishing)
Run through the checklist in Section 3 and fix issues. Produce a final **Change Report** and **Test Report** (what was built, what is mocked/stubbed, known limits).

## 2. Dependencies Between Parts

| Needs | Depends on |
|-------|------------|
| Every page | Phase B layouts + Phase C services |
| Car pages | `carsService`, `formatPKR`, `CarCard`, wishlist/compare hooks |
| Booking/Token flows | `carsService.getBySlug`, `site_settings` token amount, `paymentService` |
| Chatbot | `faqService`, `carsService.suggest`, `submit_chat_lead` |
| Admin pages | `authService`, `RequireAdmin`, admin RLS (later in Supabase), `storageService` |
| Contact/Footer/Header data | `useSiteSettings` |

## 3. Testing Checkpoints and Final Checklist

**Build and deploy readiness**
- [ ] `npm install` and `npm run build` succeed with no TypeScript errors; output in `dist`.
- [ ] `package-lock.json` present; no `bun.lock`/`bun.lockb`; `.npmrc` has `legacy-peer-deps=true`; `.nvmrc` present.
- [ ] `wrangler.jsonc` present (`assets.directory`, `not_found_handling`, `run_worker_first`, `ai` binding); no `public/_redirects`, no `functions/` folder; refresh on `/cars/some-slug` and `/admin/cars` does not 404 and `/api/chat` is never answered by `index.html`.
- [ ] Worker code matches `07_AI_Workers.md` (tools, prompt, security checks, response contract).
- [ ] `.env.example` lists every variable in `02_TRD.md` Section 11; no secrets in code.

**UI fidelity**
- [ ] Every one of the 25 screens exists as a page, mobile and desktop, matching the Zip (spot-check header, footer, floating widgets, mobile bottom bar).
- [ ] Colors/fonts/spacing/radius identical to tokens in `04`; no new styles invented.
- [ ] Admin mobile drawer works on all admin mobile screens (except Login).
- [ ] Booking Confirmation shows all three states; Car Listing/Wishlist/Compare empty states work.
- [ ] RTL: language toggle flips layout/fonts on all public pages; numbers/prices stay readable.

**Functionality**
- [ ] Filters/sort/pagination work and persist in the URL; shared URLs reproduce the same results.
- [ ] Wishlist (+share), Compare (max 3), Recently Viewed work and persist.
- [ ] All forms validate and show loading/success/error states: inquiry, contact, test drive, token booking, trade-in, chatbot lead.
- [ ] Token flow never shows Success unless the status is `paid`.
- [ ] EMI math correct (reducing-balance formula) and matches the donut/table.
- [ ] Chatbot works without an LLM (suggestions, FAQs, lead capture) and falls back silently if `/api/chat` is absent.
- [ ] Admin: login/guard, dashboard, car CRUD with uploads, inquiries, test drives (list + calendar), token actions, trade-in offers, FAQ CRUD, settings save, CSV exports.
- [ ] Contact info/hours/WhatsApp are driven by `site_settings` everywhere.

**Data and security**
- [ ] All service calls use the exact table/column/RPC names from `05_Backend_Schema.md`; types mirror them.
- [ ] No direct public table writes; only RPC functions for submissions.
- [ ] Service role key / provider keys appear nowhere in the frontend or repo.
- [ ] Mocks only active in DEV when env vars are missing.

**Quality**
- [ ] No console errors on any route; images have alt text; keyboard navigation works for menus, drawers, accordions, modals.
- [ ] Lighthouse mobile: Performance 80+, Accessibility 90+ (best effort).

## 4. Finish

When done, output: (1) Change Report (files/features created), (2) Test Report (checklist results), (3) a short list of items intentionally stubbed (payments gateway, chat LLM, real images) and what each needs next.
