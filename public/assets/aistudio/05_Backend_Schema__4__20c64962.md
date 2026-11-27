# 05_Backend_Schema.md — Elite Motors: Backend Schema (Supabase / PostgreSQL)

> **Planning document only.** AI Studio must NOT create a database. AI Studio writes Supabase-ready code using the exact table/column names below. ChatGPT (Supabase + GitHub plugins) later creates the real Supabase project, tables, RLS, functions and buckets from this file and the final code. Table/column names here are the single source of truth.
> Related: `01_PRD.md`, `02_TRD.md`, `03_App_Flow.md`.

---

## 1. Conventions

- Schema: `public`. All primary keys `uuid default gen_random_uuid()` unless noted. Timestamps `timestamptz default now()`.
- Enumerations are `text` columns with `CHECK` constraints (allowed values listed).
- Money: `bigint` in PKR (no decimals). Phone numbers stored normalized as `+92XXXXXXXXXX`.
- Every table has RLS **enabled**. Public (anon) users never write directly to tables; public submissions go through `security definer` RPC functions (Section 5).
- `updated_at` maintained by trigger `set_updated_at()` on tables that have it.
- Single admin: identified by `profiles.role = 'admin'` and helper `public.is_admin()`.

## 2. Tables

### 2.1 `profiles`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | references `auth.users(id)` on delete cascade |
| full_name | text | |
| role | text not null default 'admin' | CHECK in ('admin') |
| created_at | timestamptz | |

### 2.2 `site_settings` (single row, `id = 1`)
| Column | Type | Notes |
|--------|------|-------|
| id | int PK | CHECK (id = 1) |
| showroom_name | text not null | sample "Elite Motors" |
| tagline | text | e.g. "Luxury Showroom" |
| logo_url | text | |
| contact_phone | text | shown in header/footer/contact |
| whatsapp_number | text | digits with country code, used for `https://wa.me/<number>` |
| contact_email | text | |
| address | text | |
| map_url | text | "Get Directions" link |
| working_hours | jsonb not null default '[]' | array of `{ "label": "Monday – Thursday", "hours": "10:00 AM – 8:00 PM" }` |
| social_links | jsonb not null default '{}' | `{ "facebook": "", "instagram": "", "youtube": "", "tiktok": "" }` |
| jazzcash_account | text | showroom wallet number (shown only when needed) |
| easypaisa_account | text | |
| token_amount_pkr | bigint not null default 50000 | booking token |
| token_refund_hours | int not null default 48 | |
| refund_policy_text | text | |
| default_interest_rate | numeric(5,2) not null default 16.50 | EMI calculator default |
| seo_title | text | |
| seo_description | text | |
| updated_at | timestamptz | |

### 2.3 `chatbot_settings` (single row, `id = 1`)
| Column | Type | Notes |
|--------|------|-------|
| id | int PK | CHECK (id = 1) |
| greeting_en | text | sample "Assalam-o-Alaikum! Looking for a car in PKR?" |
| greeting_ur | text | |
| handoff_to_whatsapp | boolean not null default true | |
| bilingual_enabled | boolean not null default true | |
| updated_at | timestamptz | |

### 2.4 `banners`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| title | text | |
| subtitle | text | |
| image_url | text not null | |
| link_url | text | |
| sort_order | int not null default 0 | |
| is_active | boolean not null default true | |
| created_at | timestamptz | |

### 2.5 `team_members`
`id`, `name text not null`, `role_title text`, `photo_url text`, `sort_order int default 0`, `is_active boolean default true`, `created_at`.

### 2.6 `testimonials`
`id`, `customer_name text not null`, `rating smallint not null` (CHECK 1-5), `body text not null`, `car_label text`, `is_published boolean default true`, `sort_order int default 0`, `created_at`.

### 2.7 `faqs` (used by public FAQ page AND chatbot)
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| category | text not null | CHECK in ('buying','test_drive','payments_token','installments','trade_in','documents') |
| question_en | text not null | |
| question_ur | text | |
| answer_en | text not null | |
| answer_ur | text | |
| is_enabled | boolean not null default true | |
| sort_order | int not null default 0 | |
| created_at | timestamptz | |

UI label mapping: `payments_token` = "Payments & Token", `installments` = "Installments / Financing". The admin Chatbot Knowledge screen manages this same table.

### 2.8 `cars`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| slug | text unique not null | URL: `/cars/:slug`, e.g. `toyota-corolla-altis-grande-2022-lahore` |
| title | text not null | "Toyota Corolla Altis 1.8 Grande 2022" |
| brand | text not null | Toyota, Honda, Kia, BYD, Suzuki, ... |
| model | text not null | |
| variant | text | |
| year | smallint not null | |
| condition | text not null | CHECK in ('new','used') |
| is_certified | boolean not null default false | shows "Certified Used" in compare |
| price_pkr | bigint not null | |
| status | text not null default 'available' | CHECK in ('available','reserved','sold') |
| is_featured | boolean not null default false | |
| is_published | boolean not null default false | false = draft |
| mileage_km | int not null default 0 | |
| fuel_type | text not null | CHECK in ('petrol','diesel','hybrid','electric') |
| transmission | text not null | CHECK in ('automatic','manual') |
| transmission_detail | text | display, e.g. "CVT Automatic", "e-CVT" |
| engine_cc | int | null for electric |
| engine_detail | text | "1,798 cc Dual VVT-i" |
| power | text | "138 hp @ 6400 rpm" |
| color | text | |
| body_type | text not null | CHECK in ('sedan','suv','hatchback','crossover','coupe','pickup','other') |
| registration_city | text | |
| city | text not null | Lahore, Islamabad, Karachi ... (filter) |
| location_label | text | "Gulberg III Showroom, Lahore" |
| ownership | text | "1st Owner" |
| assembly | text | "Local (IMC)" / "Imported" |
| features | text[] not null default '{}' | e.g. {'Sunroof','ABS + EBD','Dual Airbags','Cruise Control'} |
| description | text | |
| description_ur | text | |
| inspection_score | numeric(3,1) | 9.6 |
| inspection_date | date | |
| inspection_report_url | text | PDF in bucket `inspection-reports` |
| video_url | text | |
| view_count | int not null default 0 | |
| sold_at | timestamptz | |
| created_at, updated_at | timestamptz | |

Indexes: `(is_published, status)`, `(brand)`, `(price_pkr)`, `(year)`, `(city)`, `(fuel_type)`, `(body_type)`, GIN on `to_tsvector('simple', title || ' ' || brand || ' ' || model)`, unique `(slug)`.

### 2.9 `car_images`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| car_id | uuid not null | FK `cars(id)` on delete cascade |
| storage_path | text not null | path in bucket `car-images` |
| url | text not null | public URL |
| alt_text | text | |
| sort_order | int not null default 0 | |
| is_cover | boolean not null default false | |
| created_at | timestamptz | |

Index `(car_id, sort_order)`. Partial unique index: one cover per car `unique (car_id) where is_cover`.

### 2.10 `inquiries`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| car_id | uuid | FK `cars(id)` on delete set null |
| name | text not null | |
| phone | text not null | |
| email | text | |
| subject | text | CHECK in ('car_availability_pricing','bank_financing_emi','trade_in_valuation','showroom_visit','general') |
| message | text | |
| source | text not null default 'website_form' | CHECK in ('website_form','whatsapp','ai_chatbot') |
| status | text not null default 'new' | CHECK in ('new','contacted','closed') |
| internal_notes | text | admin only |
| created_at, updated_at | timestamptz | |

Indexes: `(status, created_at desc)`, `(source)`, `(car_id)`.

### 2.11 `test_drives`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| car_id | uuid not null | FK `cars(id)` |
| full_name | text not null | |
| phone | text not null | |
| email | text | |
| preferred_date | date not null | |
| time_slot | text not null | CHECK in ('10:00 AM','12:00 PM','2:00 PM','4:00 PM','6:00 PM') |
| location_type | text not null | CHECK in ('showroom','home') |
| notes | text | customer notes |
| status | text not null default 'pending' | CHECK in ('pending','confirmed','completed','cancelled') |
| admin_notes | text | |
| license_consent | boolean not null default false | must be true |
| created_at, updated_at | timestamptz | |

Indexes: `(status, preferred_date)`, `(car_id)`.

### 2.12 `token_payments`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| booking_ref | text unique not null | generated: `EM-<year>-<4-digit sequence>`, e.g. `EM-2026-0842` (sequence `token_booking_seq`) |
| car_id | uuid not null | FK `cars(id)` |
| full_name | text not null | |
| phone | text not null | |
| cnic | text | optional |
| email | text | |
| method | text not null | CHECK in ('jazzcash','easypaisa') |
| wallet_number | text not null | customer's wallet number |
| amount_pkr | bigint not null | copied from `site_settings.token_amount_pkr` at creation |
| transaction_id | text | provider or customer-entered TID |
| status | text not null default 'pending' | CHECK in ('pending','paid','failed','rejected','refunded') |
| failure_reason | text | |
| terms_accepted | boolean not null default false | must be true |
| verified_at | timestamptz | |
| refunded_at | timestamptz | |
| admin_notes | text | |
| created_at, updated_at | timestamptz | |

Indexes: `(status, created_at desc)`, `(car_id)`, unique `(booking_ref)`.
UI mapping for Booking Confirmation: `paid` = Success, `pending` = Pending verification, `failed`/`rejected` = Failed.

### 2.13 `trade_in_requests`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| full_name | text not null | |
| phone | text not null | |
| email | text | |
| brand | text not null | |
| model | text not null | |
| variant | text | |
| year | smallint not null | |
| mileage_km | int | |
| fuel_type | text | CHECK in ('petrol','hybrid','diesel','electric') |
| transmission | text | CHECK in ('automatic','manual') |
| color | text | |
| city | text | |
| registration_city | text | |
| expected_price_pkr | bigint | |
| condition | text | CHECK in ('excellent','good','fair') |
| accident_history | boolean not null default false | |
| wants_trade_for_new | boolean not null default false | |
| photos | text[] not null default '{}' | storage paths in bucket `trade-in-photos` (max 8) |
| status | text not null default 'new' | CHECK in ('new','evaluating','offer_sent','closed') |
| offer_amount_pkr | bigint | |
| offer_message | text | |
| internal_notes | text | |
| created_at, updated_at | timestamptz | |

### 2.14 `chat_leads`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| name | text | |
| phone | text not null | |
| budget_pkr_max | bigint | |
| interested_car_id | uuid | FK `cars(id)` on delete set null |
| language | text default 'en' | CHECK in ('en','ur') |
| conversation | jsonb not null default '[]' | array of `{ role: 'user'|'assistant', text, at }` |
| inquiry_id | uuid | FK `inquiries(id)` on delete set null (the `ai_chatbot` inquiry row) |
| created_at | timestamptz | |

## 3. Row Level Security (RLS) Policies

`is_admin()` = `exists (select 1 from profiles where id = auth.uid() and role = 'admin')` (security definer, stable).

| Table | anon / public | admin |
|-------|---------------|-------|
| profiles | none | select own row |
| site_settings | **select** (needed by header/footer; contains no secrets) | update |
| chatbot_settings | **select** | update |
| banners | select where `is_active` | all |
| team_members | select where `is_active` | all |
| testimonials | select where `is_published` | all |
| faqs | select where `is_enabled` | all |
| cars | select where `is_published = true` | all |
| car_images | select where its car is published | all |
| inquiries | **no direct access** (insert via RPC) | all |
| test_drives | no direct access (RPC) | all |
| token_payments | no direct access (RPC + status RPC) | all |
| trade_in_requests | no direct access (RPC) | all |
| chat_leads | no direct access (RPC / server function) | all |

Notes:
- `jazzcash_account` / `easypaisa_account` are showroom wallet numbers (not secrets), but if the owner prefers, expose them only via admin; the public UI does not need to display them.
- Provider/merchant secrets are NEVER stored in any table.

## 4. Storage Buckets

| Bucket | Public read | Write | Rules |
|--------|-------------|-------|-------|
| `car-images` | yes | admin only | jpg/png/webp, max 5 MB per file; path `cars/{car_id}/{uuid}.{ext}` |
| `inspection-reports` | yes | admin only | pdf only, max 10 MB; path `cars/{car_id}/report.pdf` |
| `site-assets` | yes | admin only | logo, banners, team photos; max 5 MB |
| `trade-in-photos` | **no** | anon **insert only** (path `submissions/{uuid}/{n}.{ext}`, jpg/png/webp, max 5 MB, max 8 files); admin read (signed URLs) | anon cannot list or read |

## 5. Functions / RPC (all `security definer`, `set search_path = public`)

| Function | Called by | Behaviour |
|----------|-----------|-----------|
| `is_admin() returns boolean` | RLS | see Section 3 |
| `set_updated_at()` | triggers | sets `updated_at = now()` |
| `submit_inquiry(p_car_id uuid, p_name text, p_phone text, p_email text, p_subject text, p_message text, p_source text default 'website_form') returns uuid` | Car Detail quick inquiry, Contact form, EMI "Inquire" | validates (name 2+ chars, phone matches `^\+92\d{10}$`, message length ≤ 2000), inserts `inquiries`, returns id |
| `submit_test_drive(p_car_id uuid, p_full_name text, p_phone text, p_email text, p_preferred_date date, p_time_slot text, p_location_type text, p_notes text, p_license_consent boolean) returns uuid` | Test Drive Booking | validates date ≥ today, slot in list, consent true, car published and not sold; inserts `test_drives` |
| `submit_token_payment(p_car_id uuid, p_full_name text, p_phone text, p_cnic text, p_email text, p_method text, p_wallet_number text, p_terms_accepted boolean) returns table(booking_ref text, amount_pkr bigint, status text)` | Booking Token Payment | validates terms true, car `available`, method valid; amount taken from `site_settings.token_amount_pkr`; creates `pending` row with generated `booking_ref` |
| `get_token_payment_status(p_booking_ref text, p_phone text) returns table(booking_ref text, status text, amount_pkr bigint, method text, car_title text, car_id uuid, created_at timestamptz, failure_reason text)` | Booking Confirmation (poll every few seconds while pending) | returns a row only if `booking_ref` AND `phone` match |
| `submit_trade_in(p_payload jsonb) returns uuid` | Sell Your Car | validates required fields, photos ≤ 8, inserts `trade_in_requests` |
| `submit_chat_lead(p_name text, p_phone text, p_budget_pkr_max bigint, p_interested_car_id uuid, p_language text, p_conversation jsonb) returns uuid` | Chatbot | inserts `inquiries` (source `ai_chatbot`, subject `general`) and `chat_leads` linked by `inquiry_id`; rejects more than 3 submissions per phone per hour (`rate_limited`) |
| `increment_car_view(p_car_id uuid) returns void` | Car Detail (once per session per car) | `view_count = view_count + 1` for published cars |
| `admin_dashboard_stats() returns jsonb` | Admin Dashboard | admin only (checks `is_admin()`); returns `{ total_cars, available, sold, reserved, new_inquiries, pending_drives, pending_tokens, inquiries_30d: [{date,count}], cars_by_body_type: [{body_type,count}] }` |
| `admin_set_car_status(p_car_id uuid, p_status text) returns void` | optional helper | admin only; sets `status` and `sold_at` |

Grants: all public RPCs (`submit_*`, `get_token_payment_status`, `increment_car_view`) are `revoke all ... from public` then `grant execute ... to anon, authenticated`; `admin_*` functions are executable by `authenticated` only and check `is_admin()` internally. The Cloudflare Worker chatbot (`07_AI_Workers.md`) uses only the anon key: it reads `cars`, `car_images`, `faqs`, `chatbot_settings`, `site_settings` through RLS and writes only through `submit_chat_lead`.

Triggers: `set_updated_at` on `site_settings`, `chatbot_settings`, `cars`, `inquiries`, `test_drives`, `token_payments`, `trade_in_requests`. Sequence `token_booking_seq` starts at 1.

## 6. Auth

- Supabase Auth, email + password. **Public sign-ups disabled.** One admin user is created manually (by ChatGPT/owner) and a matching `profiles` row with `role = 'admin'` is inserted.
- Forgot password uses `supabase.auth.resetPasswordForEmail`; Admin Account tab uses `supabase.auth.updateUser({ password })`.
- Frontend admin guard: session exists AND `profiles.role = 'admin'`; otherwise redirect to `/admin/login`.

## 7. Seed Data (for ChatGPT to insert)

- `site_settings` row (id 1) and `chatbot_settings` row (id 1) with the Stitch sample values (name Elite Motors, token 50000, refund 48 hours, rate 16.5).
- 8-12 sample cars with images matching Stitch (Toyota Corolla Altis Grande, Honda Civic RS Turbo, Kia Sportage AWD, BYD Atto 3, Suzuki Swift GLX, Toyota Fortuner Legender, Mercedes-Benz E200 AMG, Toyota Corolla Cross Hybrid, Honda Civic Oriel).
- ~10 FAQs (all 6 categories), 3 testimonials, 4 team members, 2 banners.

## 8. Data Access Map (UI to tables)

| Screen | Reads | Writes |
|--------|-------|--------|
| Home | `cars`, `car_images`, `testimonials`, `banners`, `site_settings` | none |
| Car Listing / Compare / Wishlist | `cars`, `car_images` | none |
| Car Detail | `cars`, `car_images` | RPC `increment_car_view`, `submit_inquiry` |
| Test Drive Booking | `cars` | RPC `submit_test_drive` |
| Booking Token Payment / Confirmation | `cars`, `site_settings` | RPC `submit_token_payment`, `get_token_payment_status` |
| Sell Your Car | none | storage `trade-in-photos`, RPC `submit_trade_in` |
| EMI Calculator | `cars`, `site_settings` | `submit_inquiry` |
| About / Contact / FAQ | `team_members`, `testimonials`, `site_settings`, `faqs` | `submit_inquiry` (Contact) |
| Chatbot | `faqs`, `chatbot_settings`, `cars` | `submit_chat_lead` |
| Admin screens | all tables via admin RLS | all, plus storage buckets |
