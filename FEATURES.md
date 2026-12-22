# KiranaKhata — Features (`v1.2.0`)

A minimal, mobile-first, installable PWA credit & advance ledger built for local kirana shops using **Next.js (App Router)**, **Tailwind CSS v4**, **MongoDB (Mongoose)**, and **Brevo REST API**.

## 1. Multi-Language Support (`en` | `te` | `hi`)
- Persistent `preferredLanguage` stored on each `Shop` document in MongoDB.
- Switch anytime from Header, Mobile Menu, or Auth screens (`English`, `తెలుగు`, `हिन्दी`).
- Localized dictionary (`src/lib/i18n.ts`) covering:
  - WhatsApp bill messages (headers like `Pending Bill`, `బాకీ బిల్లు`, `बकाया बिल` and totals).
  - Offline warnings & strict online payment prompts.
  - Cloud-save animated confirmation modal (`"Saved to cloud"` / `"క్లౌడ్‌లో సేవ్ చేయబడింది"` / `"क्लाउड में सेव हो गया"`).
  - Server/maintenance fee explanation, pre-expiry banner, UPI instructions, and help text.

## 2. Authentication, Onboarding & Admin Role
- **Email-first registration** with 6-digit OTP sent via Brevo (bcrypt-hashed in DB, 10-min expiry, max 5 failed attempts lockout, 60s resend cooldown).
- **Mandatory Phone Guard:** Verified users without a phone number are intercepted by both Edge middleware (`src/middleware.ts`) and server API guards (`requireShopGuard`) and redirected to `/setup-phone`.
- **Dual Login:** Sign in with either 10-digit Indian mobile number (strips `+91`/spaces) or email + password.
- **Session Security:** HTTP-only, `SameSite=Lax`, `Secure` (production) JWT cookies using `jose` with `sessionVersion`.
- **Forgot / Reset Password:** Email OTP flow that increments `sessionVersion` on `Shop`, immediately invalidating all existing sessions across devices.
- **Server-Side Admin Routing:** `AdminConfig` in MongoDB stores `adminPhone`, `upiId`, `upiName`, and `monthlyFee` (default `₹35`). Matching phones (checked strictly server-side with env fallback) receive an `admin` role JWT and land on `/admin`.

## 3. Core Ledger & Offline/Online Rules
- **Append-Only `Transaction` Ledger:** Every item and payment is a timestamped document; `totalPending` is always recalculated server-side via MongoDB aggregation.
- **Direct Add & Cascading Delete:** Create customers with or without an initial credit item; deleting a customer cascades to their transactions.
- **Fast Debounced Search:** Filter by customer name or phone number (normalizes `+91`/spaces) + status filter tabs (`All` / `Pending` / `Paid`).
- **Offline Item Queue (`pendingItemsQueue`):** Add customers or credit items while offline using a unique `clientTxId` (UUID). On reconnect (`online` event, window focus, or manual **Sync Now**), items push sequentially to MongoDB and are immediately removed from local storage once confirmed.
- **Strict Online Payments:** Recording partial payments or tapping **Mark Paid** is blocked offline with a localized modal warning.
- **Animated Cloud Save Modal:** Sleek SVG checkmark modal confirming cloud save (~1.2s auto-close).
- **30-Day Auto-Delete Grace:** When balance reaches `0`, the customer is marked `status: 'paid'` with `deleteAt = now + 30 days` (MongoDB TTL index). Adding new credit before cleanup resets `status: 'active'` and unsets `deleteAt`.
- **Editable/Deletable Entries & Customers:** Edit item name, amount, or date (automatically keeping any linked payment matched), delete entries with balance recalculation, and edit customer name/phone via `PATCH /api/customers/[id]`.
- **Per-Item Mark Paid:** Tap **Mark Paid** on any individual credit item to settle just that item online via `POST /api/transactions/[txId]/mark-paid` (creates a linked append-only payment record so balances remain exact; deleting either record keeps both in sync).
- **Shopkeeper Settings (`/settings`):** Update shop name, mobile number (`PATCH /api/shop/profile`, re-issues JWT session), and preferred language anytime.
- **Auth Polish & Env-Seeded Admin Login:** Confirm Password field on `/register`, Show/Hide password eye icons across all password inputs, and direct server-side admin auto-seed login via `DEFAULT_ADMIN_PHONE` + `DEFAULT_ADMIN_PASSWORD` in `.env` (never exposed in client bundles).

## 4. WhatsApp Integration (₹0 Free Tier)
- **WhatsApp & SMS Integration (₹0 Free Tier):** Single customer bill + sequential **Remind All Pending** queue supporting both `wa.me/91<phone>` (WhatsApp) and plain-text `sms:+91<phone>?body=...` (direct SMS for customers without WhatsApp).
- **Public Customer Balance Check (`/check-balance`):** Direct customers can enter their 10-digit mobile number to view their pending balances and itemized bills grouped by shop name (read-only, no login required, handles multi-shop selection automatically).
- **8 Indian Languages via Clean "More" Overlay:** Top 3 quick switches (`EN | తెలుగు | हिन्दी`) plus a centered **More** modal featuring **Tamil, Kannada, Marathi, Bengali, and Gujarati**.
- **Admin Panel Upgrade (`/admin`):** Admin account excluded from the shops list and protected from accidental expiry; adds **All / Expired / Due ≤3d / Active / Trial** filter tabs, sorting (**Due Soonest**, **Newest**, **Most Customers**, **Highest Pending**), per-shop customer/pending usage counts, and a read-only **View Customers** peek modal.
- **Remind All Pending Queue:** Sequential modal stepping through every customer with `totalPending > 0` (`Send & Next →`, `Skip`, and progress bar).

## 5. Subscription, UPI Renewal & Admin Console
- **30-Day Free Trial** automatically assigned on signup.
- **Server & Maintenance Fee Prompt:** Explains clearly in preferred language that the monthly fee covers hosting, backups, and maintenance.
- **Pre-Expiry Banner:** Dismissible amber bar shown when `daysRemaining <= 3` (still active).
- **Dedicated `/subscription` Page:** Always accessible even when expired. Shows plan status, last payment date/amount, valid till date, live days remaining badge, last 12 payment history entries, and dynamic UPI renewal button.
- **Non-Dismissible Expiry Modal:** Blocks ledger pages and APIs (`402 Payment Required`) with UPI deep link (`upi://pay?...`), WhatsApp payment screenshot proof button, **Refresh / Recheck Status**, and WhatsApp help button.
- **Offline Queue Grace on Expiry:** Queued offline items can still sync via `X-Offline-Sync: 1` header so no credit entry is trapped on expiry.
- **Early Renewal Stacking:** Admin's **Mark Paid (+30d)** adds 30 days on top of the current expiry if active, or from `now` if expired.
- **Admin Console (`/admin`):** Searchable shop list, quick actions (**Mark Paid +30d**, **Extend Custom Days**, **Expire**), and live `AdminConfig` settings card.

## 6. PWA & Responsive UX
- **Installable Fullscreen PWA & Animated Loading Screen:** `manifest.webmanifest` uses `display: "fullscreen"` with `display_override: ["fullscreen", "standalone"]` and `viewportFit: "cover"` to hide the URL bar when installed. Includes a data-driven animated KiranaKhata logo splash screen credited **"by Anand Kumar"** that resolves immediately on offline/network failure.
- **Cloudinary Optional Photos & Full-Size Lightbox:** Optional customer profile photos (`kirana_khata/customer_profiles`) and shop photos (`kirana_khata/shop_photos`) compressed client-side, cached locally in `kiranakhata-media-v1` SW cache for offline viewing, clickable for full-size lightbox preview, and automatically deleted from Cloudinary whenever replaced, removed, or when a customer is deleted.
- **Weekday Payment Tracking:** Every item and payment records its `weekday` and displays localized weekday + date (e.g., `Mon, 21 Dec 2026`) in ledger rows, `/check-balance`, WhatsApp bills, and SMS messages.
- **Localized Auth & Customer Mobile-Only Login:** `/login`, `/register`, `/verify-otp`, `/setup-phone`, and `/forgot-password` switch labels immediately across all 8 languages via `src/lib/auth-i18n.ts`. `/login` includes a **Customer Balance** tab (mobile number only, no password) showing a clear localized message if not registered with any shopkeeper.
- **Dynamic UPI QR Code (Admin-Configurable Amount):** `/subscription` and the expiry renewal modal generate an offline-ready scannable UPI QR code dynamically from `AdminConfig.upiId` and `AdminConfig.monthlyFee` (never hardcoded), complete with a **Download QR** button.
- **Shop Payment QR Upload & Instant "My QR" Button:** Shopkeepers can upload/replace/remove their PhonePe/GPay/Paytm QR (`kirana_khata/shop_qr_codes` in Cloudinary, old asset auto-deleted). Shows an instant **My QR** button in the header and exposes the QR inside `/check-balance` with a **Save to Gallery** button.
- **Customer Portal Auto-Remember & Switch UX:** `/check-balance` caches the customer's phone + last fetched balances (`localStorage`) for instant reopening while auto-refreshing fresh balances, shows shop photos + QR codes, includes a **Language Switcher**, and provides a **Logout / Switch** button to switch freely between Customer and Shopkeeper login.
- **Local 100-Item Kirana Catalog & Smart Autocomplete (`src/lib/items-catalog.ts`):** Zero-DB-cost static catalog grouped into 8 generic categories with built-in emoji icons (offline-ready, 0 KB assets), natural everyday spoken Telugu/Hindi/English phrasing + transliteration aliases (`biyyam`, `pappu`, `nune`, `cheeni`, `doodh`, `sabbu`), top-6 autocomplete sorted by recent → starts-with → contains, `localStorage` custom items + last-used price auto-prefill, and quick unit chips (`250g`, `500g`, `1kg`, `1L`, `1pkt`).
- **Dual Add Modes (Single Item + Bulk Quick-List):** Keep fast single-item entry alongside a dedicated **Quick List** modal (category pills, `- / qty / +`, editable price, sticky total, batch save via `/api/customers/[id]/transactions/batch` with offline queue fallback, and optional **Send This List on WhatsApp / SMS** prompt showing only the new list + previous pending + new grand total).
- **Permanent Settlement Proof (`$slice: -5`) & 30-Day Item TTL Cleanup:** `Customer` documents are never TTL-deleted; `settlementHistory` keeps the **last 5** full settlements (`{ amount, settledAt }`) permanently while only individual settled `Transaction` line items carry a 30-day sparse TTL index (`deleteAt`). Plain-text WhatsApp/SMS bills slice strictly *after* `lastSettledAt`, auto-translate matching catalog items, and append a localized *"Last Full Paid"* proof line.
- **Anti-Spam ₹0 Web Push (`web-push` + VAPID):** Optional shopkeeper alerts (plan marked paid/extended & 24h-throttled pre-expiry reminders, capped at 3 devices) and logged-in customer alerts (capped at 2 devices): grouped same-day item updates using `tag: "kirana-items-<customerId>"` (`renotify: false`), instant full-payment confirmation, and gentle reminders with a 3-day cooldown (`lastReminderSentAt`).
- **Responsive UX & Error Boundaries:** Mobile-first `min-h-[44px]` touch targets, sticky search bar, safe-area insets, bottom action bar on mobile, centered `max-w-5xl` desktop layout, `error.tsx`, `not-found.tsx`, `loading.tsx`, and skeleton loading states.
