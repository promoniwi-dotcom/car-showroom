# 04_UI_UX_Design_Brief.md — Elite Motors: UI/UX Design Brief

## ⚠️ STRICT INSTRUCTION (READ FIRST)

**The Google Drive Zip `EliteMotors_UI_Stitch.zip` (attached with these files) is the single source of truth for the UI.**

- Use the **exact code, layout, colors, typography, spacing, radius, shadows and component structure** from that Zip.
- **Do NOT create a new design.** Do not restyle, "improve", simplify or reinterpret any screen.
- Do NOT change layout, colors, typography, spacing, icons or components. Convert to React + TypeScript components and **wire** data, forms, auth and navigation only.
- If a screen exists in the Zip, build it from that screen's HTML. If something is missing or inconsistent, follow Section 9 and reuse the Zip's existing patterns.
- Where this brief and the Zip ever differ visually, **the Zip wins**.

Related: `01_PRD.md`, `02_TRD.md` (Section 4: conversion method), `03_App_Flow.md`, `05_Backend_Schema.md`, `06_Implementation_Plan.md`, `07_AI_Workers.md`.

**Format note:** Google AI Studio cannot attach a ZIP, so the Zip content is supplied as 5 text bundles: `UI_Code_0_Design_System_and_Shared_Head.txt`, `UI_Code_1_Public_Desktop.txt`, `UI_Code_2_Public_Mobile.txt`, `UI_Code_3_Admin_Desktop.txt`, `UI_Code_4_Admin_Mobile.txt`. Each screen appears as `===== FILE: <folder>/code.html =====` followed by its unchanged HTML (the repeated `<head>` is replaced by a `SHARED_HEAD_A/B/C` marker; the full heads are in bundle 0). Wherever these files say "the Zip", the bundles are the same content.

---

## 1. Zip Contents

The Zip folder `stitch_responsive_batch_management_system/` contains:
- `elite_motors_design_system.md` (design tokens; it mentions a `components/` folder that is **not** included in the Zip, so extract components from the screen HTML itself).
- 52 folders: 25 screens × (`_desktop` + `_mobile`) = 50, plus `home_urdu_rtl_desktop` (RTL reference) and `admin_dashboard_mobile_drawer_open` (open state of the admin mobile drawer).
- Each folder has `code.html` (Tailwind via CDN, Material Symbols, Google Fonts). Mobile designs are ~390px wide; desktop designs use `max-w-7xl` centered containers.

## 2. Design Tokens (from the Zip)

**Style:** luxury dark, premium automotive, cinematic, calm, trustworthy.

### Colors
| Token | Hex | Use |
|-------|-----|-----|
| `background` | `#0B0B0C` | page canvas |
| `surface` | `#141416` | panels, header, sidebars, drawers |
| `card` / `surface-container` | `#1A1A1D` | cards |
| `border` / `outline` | `#2A2A2E` | 1px hairlines |
| `primary` | `#C9A24B` | gold: primary actions, active states |
| `gold-light` | `#E6C77A` | hover/accent |
| `on-primary` | `#0B0B0C` | text on gold |
| `text-primary` (`on-background`) | `#F5F2EA` | main text |
| `text-muted` | `#9A978F` | secondary text |
| `success` | `#3DBE7A` | available/paid/verified (`on-success #0B0B0C`) |
| `error` | `#E5534B` | errors/failed/destructive (`on-error #0B0B0C`) |
| `warning` | `#E0A93B` | pending/warning (`on-warning #0B0B0C`) |

Gold is reserved for primary actions, active states and key highlights; semantic colors only for status.

### Typography
- Headings: **Playfair Display** (600/700). Body/UI: **Inter** (400-700). Urdu (RTL): **Noto Nastaliq Urdu** (headings), **Noto Naskh Arabic** (body).
- Scale: `display-lg` 48/56 (mobile 32/40), `display-md` 36/44 (mobile 26/34), `headline-lg` 30/38, `headline-md` 24/32, `headline-sm` 20/28 (Playfair); `title-lg` 18/26, `title-md` 16/24, `body-lg` 16/24, `body-md` 14/22, `body-sm` 12/18, `label-lg` 14/20 (600), `label-md` 12/16 (600), `label-sm` 12/16 (500) (Inter); `urdu-headline` 28/48 (700), `urdu-body` 15/26.
- Use `tabular-nums` on prices, mileage, years and installment figures.

### Spacing, Radius, Elevation, Motion
- 8px grid with a 4px half-step: `gutter-xs 4`, `sm 8`, `md 16`, `lg 24`, `xl 32`, `section 48`, `page-margin 24`. Desktop container `max-w-7xl`, 24px gutters. Mobile: 16px horizontal padding.
- Radius: `sm 4`, `DEFAULT 8` (badges, chips, toggles), `md 12` (buttons, inputs), `lg 16` (cards, summary panels, modals), `xl 24`, `full 9999` (pills).
- Depth by tonal stepping (`#0B0B0C` to `#141416` to `#1A1A1D`) + 1px `#2A2A2E` borders; soft shadows on cards; gold glow on primary-button hover; modals/drawers/sticky headers use dark surface + backdrop blur.
- Motion: state changes 150ms ease-out; surfaces enter 250ms `cubic-bezier(0.2,0,0,1)`, exit 150ms `cubic-bezier(0.3,0,1,1)`; car-card image scales to 1.03 on hover.

### Component styles (copy from the Zip's markup)
- **Buttons:** primary = solid gold + dark text, radius 12, gold glow hover; secondary = gold outline; ghost = text; icon buttons; destructive = red.
- **Inputs:** dark fill, 1px border, gold focus ring, floating/clear labels, red inline errors.
- **Cards:** `#1A1A1D`, 1px border, radius 16; car card = image on top, badges (New/Used/Featured/Sold), heart, price in gold/tabular, spec line.
- **Badges/Chips:** pills or 8px radius; status colors as above.
- **Tabs, Accordion, Stepper, Drawer, Modal, Toast, Skeleton, Pagination, Table:** reproduce as seen in the Zip.
- **Icons:** Material Symbols Outlined, thin line (1.5px look). Keep the same icon names as the Zip.
- **Voice:** verb-led labels ("Browse Cars", "Book Test Drive", "Pay Token Amount", "Calculate Installment"). Prices `PKR 8,950,000`; phone inputs default `+92`.

## 3. Global Layout Elements

- **Public header (desktop):** logo (car icon + "Elite Motors" + "Luxury Showroom"), nav (Home, Cars, Compare, Sell Your Car, EMI Calculator, About, Contact), wishlist heart, `EN | اردو` toggle, gold **Book Test Drive**.
- **Public header (mobile):** logo, language toggle, heart, hamburger; sticky top; **sticky bottom action bar** (Call, WhatsApp, Inquiry).
- **Floating widgets:** AI chat bubble (round, gold border, `smart_toy` icon) + WhatsApp (round green, `chat` icon), bottom-right (`bottom-6 right-6` desktop; `bottom-20 right-4` mobile above the action bar).
- **Checkout header** (Booking Token Payment, Booking Confirmation): logo + secure badge only.
- **Footer:** logo, about text, quick links, contact info, social icons, "© 2026 Elite Motors. All rights reserved."
- **Admin desktop:** left sidebar (logo, "Owner Admin", 10 items with icons: dashboard, Cars, add_circle Add Car, mail Inquiries & Leads, event_available Test Drives, payments Token Payments, swap_horiz Trade-in Requests, smart_toy Chatbot, settings Site Settings, logout Logout) + top bar (title, search, bell, avatar).
- **Admin mobile:** top bar with hamburger; the drawer is shown in `admin_dashboard_mobile_drawer_open` (overlay, gold active item, same items). Implement this drawer on **every** admin mobile screen except Admin Login.

## 4. Responsive Behavior

- One React component per screen. **Mobile layout below `md` (768px); desktop layout from `md` upward**, using the Zip's mobile and desktop markup respectively (single-column stacks, bottom sheets for filters, horizontal swipe for compare columns, full-height sheets for admin detail drawers, card lists instead of admin tables on mobile).
- Between 768px and 1024px use the desktop structure with the Zip's grid behavior collapsing gracefully (no horizontal page scroll; wide tables scroll inside their own container).
- Safe areas: keep the mobile bottom bar clear of device insets; floating buttons never overlap the bottom bar or form submit buttons.

## 5. Screen-to-Route Mapping

Zip folder prefix (append `_desktop` / `_mobile`) → route → React component (all in `src/pages/...`).

### Public
| # | Zip folder prefix | Route | Component |
|---|-------------------|-------|-----------|
| 1 | `home` (+ `home_urdu_rtl_desktop`) | `/` | `Home` |
| 2 | `car_listing` | `/cars` | `CarListing` |
| 3 | `car_detail` | `/cars/:slug` | `CarDetail` |
| 4 | `compare_cars` | `/compare` | `CompareCars` |
| 5 | `wishlist` | `/wishlist` | `Wishlist` |
| 6 | `test_drive_booking` | `/test-drive` | `TestDriveBooking` |
| 7 | `booking_token_payment` | `/reserve/:slug` | `BookingTokenPayment` |
| 8 | `booking_confirmation` | `/booking/confirmation/:bookingRef` | `BookingConfirmation` (3 states in one screen) |
| 9 | `sell_your_car` | `/sell-your-car` | `SellYourCar` |
| 10 | `emi_calculator` | `/emi-calculator` | `EmiCalculator` |
| 11 | `about_us` | `/about` | `AboutUs` |
| 12 | `contact_us` | `/contact` | `ContactUs` |
| 13 | `faq` | `/faq` | `Faq` |
| 14 | `ai_chatbot_panel` | (global widget) | `ChatBubble` + `ChatPanel` (collapsed bubble, desktop panel, mobile full sheet) |
| 15 | `privacy_policy_terms` | `/privacy-terms` | `PrivacyPolicyTerms` |

### Admin
| # | Zip folder prefix | Route | Component |
|---|-------------------|-------|-----------|
| 16 | `admin_login` | `/admin/login` | `AdminLogin` |
| 17 | `admin_dashboard` (+ `admin_dashboard_mobile_drawer_open`) | `/admin` | `AdminDashboard` |
| 18 | `admin_cars_management` | `/admin/cars` | `AdminCarsManagement` |
| 19 | `admin_add_edit_car` | `/admin/cars/new`, `/admin/cars/:id/edit` | `AdminAddEditCar` |
| 20 | `admin_inquiries_leads` | `/admin/inquiries` | `AdminInquiriesLeads` |
| 21 | `admin_test_drive_bookings` | `/admin/test-drives` | `AdminTestDriveBookings` |
| 22 | `admin_token_payments` | `/admin/token-payments` | `AdminTokenPayments` |
| 23 | `admin_trade_in_requests` | `/admin/trade-ins` | `AdminTradeInRequests` |
| 24 | `admin_chatbot_knowledge` | `/admin/chatbot` | `AdminChatbotKnowledge` |
| 25 | `admin_site_settings` | `/admin/settings` | `AdminSiteSettings` |

Only `NotFound` (404) has no Zip screen: build it minimally with the same tokens and layout.

## 6. Stitch to React: Same vs Wire

**Keep exactly the same:** all Tailwind classes/tokens, section order, spacing, radius, colors, fonts, icon names, copy style, hover/focus/animation behavior, header/footer/floating widgets, status colors, empty/success/error variants shown in the Zip (e.g. empty state on Car Listing/Wishlist/Compare, three Booking Confirmation states, upload progress on Add/Edit Car, validation and success toasts).

**Wire (make functional):** data from Supabase via services; forms (react-hook-form + zod); filters/sort/pagination through URL params; wishlist/compare/recently viewed (localStorage); language toggle + RTL; auth + admin guard; uploads; drawers/modals/tabs/accordions; EMI calculation; calendar view; CSV export; chatbot flow; real routes replacing `#home`, `#detail`, `#wishlist`, `#test-drive`, `#sell`, `#whatsapp` placeholder links.

## 7. RTL (Urdu)

- Reference: `home_urdu_rtl_desktop` (`<html lang="ur" dir="rtl">`, Noto Nastaliq/Naskh fonts, mirrored layout, Urdu labels such as "AI اسسٹنٹ سے چیٹ کریں", "واٹس ایپ").
- For all other public screens derive RTL automatically: set `dir="rtl"` on `<html>`, use Tailwind logical utilities (`ms-/me-/ps-/pe-/start-/end-/text-start`) when converting the Zip classes (`ml/mr/pl/pr/left/right`), mirror directional icons (arrows, chevrons), keep numbers/prices/phones LTR inside RTL text (`dir="ltr"` spans), use Urdu fonts and larger line-height (`urdu-*` tokens).
- The admin panel stays LTR/English.

## 8. Images & Icons Direction

- The Zip uses Stitch-hosted placeholder images (`lh3.googleusercontent.com`): hero (cinematic dark car), car photos, About (showroom/team), banners, trade-in samples. These are **temporary**. Car photos will come from `car_images`; static images are centralized in `src/config/images.ts` so the later Images workflow can replace them (logo, hero, banners, team, about, body-type tiles, testimonials avatars, favicon).
- Icons are Material Symbols (font) as in the Zip: keep them. (If the Images workflow later requests custom icons, they replace via the same config.)
- Wallet logos in Token Payment (JC / EP badges) are simple text/placeholder badges in the Zip: keep them.
- All images need `alt` text, reserved aspect ratio, lazy loading (hero eager).

## 9. Accessibility Notes

- Contrast: gold `#C9A24B` and text `#F5F2EA` on `#0B0B0C`/`#141416` meet AA for text; keep muted text (`#9A978F`) at 14px+ for body copy.
- Visible gold focus ring on all interactive elements; logical tab order; skip-to-content link.
- Drawers, modals, chat panel: focus trap, `Esc` to close, `aria-modal`, return focus on close. Accordions/tabs use proper roles and arrow-key support.
- Form inputs have labels (not placeholder-only), error text linked via `aria-describedby`, required fields marked.
- Icon-only buttons have `aria-label` (e.g. wishlist heart, share, chat bubble, WhatsApp, hamburger).
- Respect `prefers-reduced-motion` (disable zoom/slide animations).
- Status is never color-only: badges include text.
- `lang` and `dir` set correctly per language.

## 10. Known Gaps / Inconsistencies in the Zip and What To Do

| # | Gap | What AI Studio should do |
|---|-----|--------------------------|
| 1 | Stitch screens are static HTML with Tailwind CDN; no behavior | Convert per `02_TRD.md` Section 4; add behavior without changing visuals |
| 2 | Links are placeholders (`#home`, `#detail`, `#wishlist`, `#test-drive`, `#sell`, `#whatsapp`) | Replace with the real routes in `03_App_Flow.md` |
| 3 | Sample contact data differs between screens (e.g. `+92 300 8459200`, `+92 321 4458901`, `concierge@elitemotors.pk`, "88-B Main Blvd, Gulberg III, Lahore") | Treat all as placeholders; read from `site_settings` everywhere |
| 4 | Images are temporary Stitch URLs | Keep only as fallbacks in `src/config/images.ts` (Section 8) |
| 5 | Admin dashboard shows 2 SVG charts; the intended set is 3 (Inquiries 30-day line, Cars by Body Type donut, Top Viewed Cars bars) | Implement all three in the Zip's visual style (Top Viewed is already a list with counts: render it as the bar/list style used in the Zip) |
| 6 | Urdu RTL exists only for Home (desktop) | Derive RTL for all public screens as in Section 7 |
| 7 | `components/` folder referenced by `elite_motors_design_system.md` is missing | Build components by extracting repeated markup from the screen HTML |
| 8 | Admin Add/Edit Car, Site Settings and Chatbot screens show a subset of sample options (e.g. only Toyota/Honda in brand select, a few feature checkboxes) | Populate options from data (brands from distinct `cars.brand` + free text, features list from a constants array plus custom entries) using the same control styles |
| 9 | Admin sample FAQ labels use "Payments"/"Financing" | Map to categories `payments_token` / `installments` from `05_Backend_Schema.md` |
| 10 | Admin Login mobile has no hamburger/drawer by design | Keep as in the Zip |
| 11 | Sample data (names, bookings, counts like 48 cars, PKR 850,000 received) | Replace with live data; keep the same visual formatting |

If any other inconsistency appears, follow the nearest equivalent pattern from the Zip and note it in the final report; do not redesign.
