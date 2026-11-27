# 03_App_Flow.md — Elite Motors: User & Admin Experience

> Page/route names match the Stitch screen names (folder names in the Zip, see `04` Section 5). Data and RPC names match `05_Backend_Schema.md`.
> Related: `01_PRD.md`, `02_TRD.md`, `04_UI_UX_Design_Brief.md`, `06_Implementation_Plan.md`.

---

## 1. Route Map

### Public routes (layout: `PublicLayout`; checkout pages use `CheckoutLayout`)

| Route | Page component | Stitch screen | Notes |
|-------|----------------|---------------|-------|
| `/` | `Home` | Home (`home_*`, `home_urdu_rtl_desktop`) | |
| `/cars` | `CarListing` | Car Listing | filters in query params: `condition, brand, model, maxPrice, yearFrom, yearTo, fuel, transmission, city, sort, page, q, bodyType` |
| `/cars/:slug` | `CarDetail` | Car Detail | |
| `/compare` | `CompareCars` | Compare Cars | `?cars=slug1,slug2,slug3` (also kept in localStorage) |
| `/wishlist` | `Wishlist` | Wishlist | `?ids=slug1,slug2` for shared wishlists |
| `/test-drive` | `TestDriveBooking` | Test Drive Booking | `?car=<slug>` |
| `/reserve/:slug` | `BookingTokenPayment` | Booking Token Payment | CheckoutLayout |
| `/booking/confirmation/:bookingRef` | `BookingConfirmation` | Booking Confirmation | CheckoutLayout; phone passed via router state/session, or asked once if missing |
| `/sell-your-car` | `SellYourCar` | Sell Your Car | |
| `/emi-calculator` | `EmiCalculator` | EMI Calculator | `?car=<slug>` prefill |
| `/about` | `AboutUs` | About Us | |
| `/contact` | `ContactUs` | Contact Us | |
| `/faq` | `Faq` | FAQ | `?category=` |
| `/privacy-terms` | `PrivacyPolicyTerms` | Privacy Policy & Terms | `#privacy` / `#terms` tabs |
| `*` | `NotFound` | (not in Stitch; minimal page using the same tokens: heading, text, "Back to Home" button) | |

The **AI Chatbot Panel** (Stitch `ai_chatbot_panel_*`) is not a route; it is the global `ChatPanel` opened from the floating bubble.

### Admin routes (layout: `AdminLayout`, English only, guarded by `RequireAdmin`)

| Route | Page component | Stitch screen |
|-------|----------------|---------------|
| `/admin/login` | `AdminLogin` | Admin Login (no guard) |
| `/admin` | `AdminDashboard` | Admin Dashboard |
| `/admin/cars` | `AdminCarsManagement` | Admin Cars Management |
| `/admin/cars/new` | `AdminAddEditCar` | Admin Add/Edit Car |
| `/admin/cars/:id/edit` | `AdminAddEditCar` | Admin Add/Edit Car |
| `/admin/inquiries` | `AdminInquiriesLeads` | Admin Inquiries & Leads |
| `/admin/test-drives` | `AdminTestDriveBookings` | Admin Test Drive Bookings |
| `/admin/token-payments` | `AdminTokenPayments` | Admin Token Payments |
| `/admin/trade-ins` | `AdminTradeInRequests` | Admin Trade-in Requests |
| `/admin/chatbot` | `AdminChatbotKnowledge` | Admin Chatbot Knowledge |
| `/admin/settings` | `AdminSiteSettings` | Admin Site Settings |

Admin sidebar/drawer items and their routes: Dashboard `/admin`, Cars `/admin/cars`, Add Car `/admin/cars/new`, Inquiries & Leads `/admin/inquiries`, Test Drives `/admin/test-drives`, Token Payments `/admin/token-payments`, Trade-in Requests `/admin/trade-ins`, Chatbot `/admin/chatbot`, Site Settings `/admin/settings`, Logout (signs out, goes to `/admin/login`).

## 2. Global Behaviors (every public screen)

- **Header:** logo to `/`; nav: Home `/`, Cars `/cars`, Compare `/compare`, Sell Your Car `/sell-your-car`, EMI Calculator `/emi-calculator`, About `/about`, Contact `/contact`; heart icon to `/wishlist` (badge with saved count); language toggle EN | اردو; gold **Book Test Drive** button to `/test-drive` (if a car is in context it passes `?car=`, otherwise the page asks the visitor to pick a car).
- **Mobile:** hamburger opens `MobileMenu` (same links); sticky bottom action bar: **Call** (`tel:` from settings), **WhatsApp** (`https://wa.me/<whatsapp_number>`), **Inquiry** (opens the quick inquiry form: scroll to form on Car Detail, otherwise go to `/contact`).
- **Floating buttons (all public screens, incl. checkout):** AI chat bubble (opens `ChatPanel`) and WhatsApp button. On mobile they sit above the bottom action bar.
- **Footer:** links to About, Contact, FAQ, Privacy & Terms, social icons, contact info from settings.
- **Language toggle:** switches EN/UR, sets `dir`, persists the choice; layout mirrors in RTL.
- **Checkout layout:** logo + "256-Bit Encrypted Checkout" badge only (no nav, no language toggle needed but chat/WhatsApp floating buttons remain).

## 3. Public Flows

### 3.1 Browse and discover
1. **Home** hero search (Condition, Brand, Budget) to `/cars` with query params. Featured car cards, body-type tiles (Sedan/SUV/Hatchback/Crossover to `/cars?bodyType=...`; Electric to `/cars?fuel=electric`), "Sell Your Car" CTA to `/sell-your-car`, "Browse Cars" to `/cars`.
2. **Car Listing:** change a filter or sort, then update URL params and refresh the result (page resets to 1). "Clear All" resets. Card click to `/cars/:slug`. Heart toggles wishlist. Compare checkbox adds to compare (max 3; the 4th shows a toast "You can compare up to 3 cars").
3. **Car Detail:** records one view (`increment_car_view`, once per session per car) and adds to Recently Viewed (localStorage). Actions: **Book with Token Payment** to `/reserve/:slug`; **Book Test Drive** to `/test-drive?car=slug`; WhatsApp (prefilled message with car title and link); Call; Save (wishlist); Compare; Share (Web Share API or copy link); Estimated EMI link to `/emi-calculator?car=slug`; Similar Vehicles (same brand or body type, published, not itself).
4. **Compare:** add/remove cars, "Add Another Car" opens an inventory picker (modal). Fewer than 2 cars shows the empty state with "Browse Cars". Per-car buttons: Inquire (opens quick inquiry modal) and Book Test Drive.
5. **Wishlist:** grid of saved cars; Remove, Compare, View Details; **Share Wishlist** copies `/wishlist?ids=...`; Clear All (confirm). Empty state: "No saved cars yet" + Browse Cars.

### 3.2 Inquiry (Car Detail quick form, Contact form)
- Fields: Name, Phone (+92), Message (+ Email, Subject on Contact).
- Submit: `submit_inquiry`. Success: toast/inline "Thank you, we will contact you shortly" and form reset. Error: inline message + retry. Sold car: form still works (inquire about similar).

### 3.3 Test drive booking
1. Entry from Car Detail, Compare, header button, chatbot. If no `car` param, show a car picker.
2. Form fields and validation: Full Name (required), Phone (+92, valid), Email (optional, valid), Preferred Date (today or later, no Sundays if closed per settings), Time Slot (one of five), Location (Showroom Visit default / Home Test Drive), Notes, licence consent checkbox (required).
3. Submit: `submit_test_drive`. Success: success toast + inline confirmation card ("We will confirm by phone/WhatsApp") with buttons Back to Home / Browse Cars. Error: inline.
4. Sold or reserved car: show notice and offer similar cars; the form is disabled for sold.

### 3.4 Booking token payment (3 steps)
1. **Step 1: Your Details** (name, mobile, CNIC optional, email). Car summary shows asking price and the token amount from settings; refund terms visible; terms checkbox required.
2. **Step 2: Payment.** Select wallet: JazzCash or Easypaisa; enter wallet number (+92 / 03XX format). Press **Pay Token Amount (PKR <token>)**:
   - Call `submit_token_payment` to get `booking_ref` (status `pending`).
   - Try `requestWalletApproval(booking_ref)`. If it works: show the "Waiting for payment approval on your phone" state with the instruction to approve in the wallet app. If not configured: show a "Payment request received; we are verifying it" state.
   - Poll `get_token_payment_status`.
3. **Step 3: Confirmation:** navigate to `/booking/confirmation/:bookingRef` once status is `paid`, or after the waiting state ends/times out (status shown truthfully).
4. Only `available` cars can be reserved; otherwise show "This car is no longer available" with similar cars.

### 3.5 Booking Confirmation states (from stored status)
| Stored status | UI state | Actions |
|---------------|----------|---------|
| `paid` | **Reservation Confirmed**: booking ID, vehicle, token paid, method | Download Receipt (printable view / PDF), Back to Home |
| `pending` | **Pending Verification**: "We are verifying your payment", expected time | WhatsApp Support, auto-refresh |
| `failed` / `rejected` | **Payment Failed**: reason | Try Again (back to `/reserve/:slug`), Contact Support |
| `refunded` | Show a short "Refunded" notice | Contact Support |

### 3.6 Sell Your Car (trade-in)
- Sections: 1 Car Details (Brand, Model, Variant, Year, Mileage, Fuel, Transmission, Color, City, Registration City, Expected Price), 2 Condition & Photos (Excellent/Good/Fair, Accident History Yes/No, up to 8 photos drag-drop with thumbnails and remove), 3 Contact Details (Name, Phone, Email, "interested in trading for a new car" toggle).
- Submit: upload photos to `trade-in-photos`, then `submit_trade_in`. Success state: "We will contact you within 24 hours". Errors per field; upload failures show per-file retry.

### 3.7 EMI Calculator
- Inputs: Car Price (prefill via car picker or `?car`), Down Payment (percentage slider default 30%, amount field in sync), Loan Duration chips 1Y-7Y (default 5Y), Annual Interest Rate (default `site_settings.default_interest_rate`).
- Output (live): monthly installment, principal, total interest, total payable, donut chart, yearly amortization table. Disclaimer visible.
- "Apply / Inquire for This Car" opens quick inquiry (subject `bank_financing_emi`) or goes to the car page if a car is chosen.

### 3.8 Info pages
- **About:** content from `team_members`, `testimonials`, `site_settings`; CTA to `/contact`.
- **Contact:** cards from settings (phone `tel:`, WhatsApp, email `mailto:`, address), working hours from `site_settings.working_hours`, inquiry form (`submit_inquiry`, subject dropdown: car_availability_pricing, bank_financing_emi, trade_in_valuation, showroom_visit), "Get Directions" opens `map_url`.
- **FAQ:** search + category chips filter `faqs` (enabled only); accordion; bottom CTA opens chatbot or WhatsApp.
- **Privacy & Terms:** static content with tabs and a table of contents (sticky on desktop).

### 3.9 AI Chatbot flow
1. Open from the bubble: greeting from `chatbot_settings` (language aware), quick replies: **Suggest a car for my budget**, **Showroom FAQs**, **Book a test drive**.
2. *Suggest a car:* ask budget (chips/input in PKR), optional body type/fuel, then show up to 3 car cards inside chat (photo, name, price, **View** to `/cars/:slug`).
3. *FAQs:* user types or picks a category; show the best matching enabled FAQ answer; if nothing matches and `handoff_to_whatsapp`, offer "Chat on WhatsApp".
4. *Test drive:* explain and link to `/test-drive` (or collect name/phone via lead form).
5. *Lead capture / Request Callback:* mini form (name, phone) then `submit_chat_lead`. Confirmation message inside chat.
6. Language toggle inside the panel. Typing indicator while "thinking". Mobile: full-screen sheet with close button; collapsed bubble shows the tooltip "Ask me about cars" briefly.

## 4. Auth Flow (Admin only)

1. Visit any `/admin/*` without a valid admin session, then redirect to `/admin/login`.
2. Login: email + password (show/hide), Remember me. Wrong credentials, then error state; success, then `/admin` (or the originally requested admin URL). Non-admin session is signed out with an error.
3. Forgot password: enter email, Supabase sends the reset link, confirmation message. (Reset landing uses a simple "Set new password" form on the same login page route state.)
4. Logout (sidebar/drawer): clears the session, then `/admin/login`.
5. No sign-up anywhere.

## 5. Admin Flows

### 5.1 Dashboard
Loads `admin_dashboard_stats`; cards link to the relevant lists (Total/Available/Sold to Cars, New Inquiries to Inquiries filtered New, Pending Drives to Test Drives filtered Pending, Pending Tokens to Token Payments filtered Pending). Widgets: Inquiries (30 days) line, Cars by Body Type donut, Top Viewed Cars (by `view_count`), Recent Inquiries (latest 5), Upcoming Test Drives (next 5), Latest Token Payments (latest 5). Quick actions: Add Car, View Inquiries.

### 5.2 Cars management
Search, filters (Condition, Brand, Status, Featured), table with pagination. Row actions: Edit to `/admin/cars/:id/edit`; Delete opens a confirm modal (deleting removes images from storage); Featured star toggle; status badge. Bulk actions on selected rows: Mark as Sold (sets `status='sold'`, `sold_at`), Feature Selected. "Add New Car" to `/admin/cars/new`.

### 5.3 Add/Edit Car
- Sections: 1 Basic Information (title, price, brand, model & variant, year, condition, status, featured toggle), 2 Specifications & Features (engine cc, mileage, fuel type, transmission, body type, color, registration city, city, ownership, assembly, features checkbox grid + add custom feature, description), 3 Gallery & Inspection Report (multi-image drag-drop with upload progress, reorder, cover selection, delete; inspection score/date/PDF; video URL).
- Slug auto-generated from title + city (editable, unique).
- **Save Draft** (`is_published=false`), **Publish** (`is_published=true`, requires title, brand, model, year, price, fuel, transmission, body type, city, at least one image), **Cancel** (confirm if dirty).
- Validation errors inline; upload errors per file.

### 5.4 Inquiries & Leads
Tabs All/New/Contacted/Closed with counts; source filter (Website Form, WhatsApp, AI Chatbot); date range; table; row click opens the detail drawer: full message, linked car, internal notes (autosave on blur), status dropdown, **Call** (`tel:`) and **WhatsApp** buttons. **Export CSV** exports the current filtered list.

### 5.5 Test Drive Bookings
List view and Calendar view toggle; status filter. Actions: **Confirm** (pending to confirmed), **Reschedule** (pick new date/slot), **Cancel**, **WhatsApp** (prefilled confirmation message), mark Completed. Detail drawer with notes (`admin_notes`). Calendar: month grid with dots; selecting a day shows the agenda.

### 5.6 Token Payments
Summary cards (Total Received = sum of `paid`, Pending Verification = sum of `pending`, Refunded = sum of `refunded`). Table with status filter. Drawer: booking details, transaction ID (editable), timeline. Actions: **Mark as Verified** (`paid`, set `verified_at`), **Reject** (`rejected` + reason), **Refund** (`refunded`, `refunded_at`, confirm modal), **Reserve Car** (sets the car's status `reserved`; only enabled when status is `paid`). Export CSV.

### 5.7 Trade-in Requests
Table with status; drawer shows details, uploaded photos (signed URLs, gallery), notes; **Send Offer** (amount + message; sets `offer_amount_pkr`, `offer_message`, status `offer_sent`); status dropdown (New, Evaluating, Offer Sent, Closed); Call and WhatsApp buttons.

### 5.8 Chatbot Knowledge
Tab 1: FAQ list grouped by category with enable toggle, **Add FAQ** / edit modal (category, question and answer in English and Urdu); Assistant Settings (greeting EN/UR, Handoff to WhatsApp toggle, Bilingual toggle), **Save Settings**. Tab 2: Chat Leads table (name, phone, budget, interested car, date) and conversation viewer drawer.

### 5.9 Site Settings
Tabs: Business Info; Homepage Banners (upload, reorder, title, link, active toggle); Payment Accounts (JazzCash account, Easypaisa account, Token Amount, refund hours/policy text); Social & SEO (social links, default interest rate, SEO title/description); Admin Account (change password). **Save Changes** shows the toast "Site settings saved! Public Contact Us and Footer updated." and invalidates cached settings so the public site updates.

### 5.10 Mobile admin
Top bar with hamburger; the hamburger opens the slide-in drawer (overlay, gold active item, same 10 items; see `admin_dashboard_mobile_drawer_open`). Tables become card lists; detail drawers become full-height sheets.

## 6. States (required on every data screen)

| State | Behavior |
|-------|----------|
| Loading | Skeletons (cards/table rows), not spinners alone |
| Empty | Friendly message + action (e.g. "No cars match your filters" + Reset Filters) |
| Error | Inline message + Retry button; forms keep entered data |
| Success | Toast or inline card as specified per flow |
| Offline/Supabase unavailable | Error state with retry, never a blank screen |

## 7. Permissions

| Area | Visitor | Admin |
|------|---------|-------|
| Public pages and chatbot | Yes | Yes |
| Create inquiries, test drives, token bookings, trade-in requests, chat leads | Yes (via RPC) | Yes |
| Read their own booking status | Yes (booking ref + phone) | Yes |
| Any `/admin/*` page and data | No | Yes (single owner) |
| Upload car images/PDFs/site assets | No | Yes |
| Upload trade-in photos | Yes (insert only) | Read |
