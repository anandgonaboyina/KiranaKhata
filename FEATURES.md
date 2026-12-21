# KiranaKhata — Features (`v1.0.0`)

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
- **Single Customer Bill:** One-tap `wa.me/91<phone>` link with URL-encoded, itemized, localized bill.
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
- Installable web app (`public/manifest.webmanifest` + `public/sw.js` network-first shell / cache-first static assets, never caching `/api/` responses).
- Mobile-first `min-h-[44px]` touch targets, sticky search bar, safe-area insets, bottom action bar on mobile, and centered `max-w-5xl` layout on desktop.
- Global `error.tsx`, `not-found.tsx`, `loading.tsx`, and skeleton loading states.
