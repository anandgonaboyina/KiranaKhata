# KiranaKhata — Project Pitch & Interview Story (`v1.2.0`)

Use this file to adapt LinkedIn posts, resume bullets, and 60-second / 2-minute SDE interview answers. Update it whenever a major feature, architecture decision, or edge case changes on a version bump.

---

## 1. One-Liner & Problem Statement
- **One-Liner:** *KiranaKhata is a multi-language, offline-friendly PWA credit ledger for local Indian kirana shops that runs at ₹0 messaging cost via `wa.me` links and direct UPI renewal.*
- **Problem:** Neighborhood kirana shopkeepers still track daily customer credit (*udhaar / baaki*) in fragile paper notebooks, struggle with English-only apps, face unreliable mobile data inside shops, and lose revenue because paid SMS/WhatsApp API tools cost too much for small stores.
- **Solution:** A crisp, installable web app supporting English, Telugu, and Hindi, allowing offline credit-item entry with idempotent cloud sync, enforcing strict online-only payments, sending localized itemized bills through free `wa.me` deep links, and managing subscriptions with direct UPI + a lightweight admin console.

---

## 2. System Architecture & Engineering Decisions
1. **Append-Only `Transaction` Ledger (No Mutable Balance Drift)**
   - Instead of trusting client-calculated totals or mutating a balance field directly, every credit item and payment is an immutable-intent document (`type: 'item' | 'payment'`).
   - `totalPending` is always recalculated server-side using a MongoDB `$group` aggregation (`itemSum - paymentSum`), guaranteeing financial consistency even after edits, deletes, or retries.
2. **Idempotent Offline Queue (`clientTxId` UUID)**
   - Shopkeepers can add customers or credit items with zero signal; entries land in `localStorage` (`pendingItemsQueue`) with a unique `clientTxId` unique-indexed in MongoDB.
   - When connectivity returns (`online` event, window focus, or manual **Sync Now**), queued items push sequentially. Duplicate retries safely resolve to `200 OK` without double-charging. Confirmed local items are immediately deleted so the device reflects cloud truth.
3. **Why Offline Add, Strict Online Paid?**
   - Delaying a credit item risks forgetting what a customer took; delaying a payment confirmation prevents double-settlement or conflicting balances when a shopkeeper switches devices. Payments (`type: 'payment'`) and **Mark Paid** are strictly blocked offline with a localized modal prompt.
4. **MongoDB TTL Grace Period Instead of Instant Delete**
   - When a customer's balance hits `₹0`, the record is **not** deleted immediately. It transitions to `status: 'paid'` and sets `deleteAt = now + 30 days` backed by a sparse MongoDB TTL index (`expireAfterSeconds: 0`).
   - If the customer buys on credit again before 30 days pass, the server automatically flips `status` back to `'active'` and `$unset`s `deleteAt`, giving zero-cron automated cleanup with zero accidental data loss.
5. **₹0 Free-Tier WhatsApp Integration (`wa.me` Deep Links)**
   - Instead of paying per-template fees on the WhatsApp Business API, KiranaKhata builds URL-encoded, localized bills opened directly in WhatsApp (`https://wa.me/91<phone>?text=...`) plus a sequential **Remind All Pending** queue (`Send & Next →`).
6. **Edge + Node Dual-Layer Auth with `jose`**
   - Using `jose` lets Next.js Edge middleware verify JWT signatures cleanly for zero-flicker route protection while Node.js API routes re-verify live database state (`sessionVersion`, `phoneVerified`, `subscriptionExpiresAt`).

---

## 3. Hard Edge Cases Solved
- **Mandatory Phone Guard:** If a shopkeeper verifies their email OTP and closes the tab before adding their mobile number, Edge middleware + API guards intercept every protected route/endpoint on their next login and route them directly to `/setup-phone`.
- **Instant Session Revocation (`sessionVersion`):** Resetting a password via Brevo email OTP increments `Shop.sessionVersion` in MongoDB, immediately invalidating every existing JWT cookie across all devices without needing a Redis blocklist.
- **Server-Side Only Admin Routing:** `AdminConfig` lives in MongoDB (`adminPhone`, `upiId`, `upiName`, `monthlyFee`). The fallback admin phone lives strictly in server-side env/code — never bundled in client JavaScript.
- **Offline Queue Surviving Plan Expiry:** If a shop's monthly plan expires while unsynced offline credit items sit in `pendingItemsQueue`, API routes return `402 Payment Required` for normal reads/payments, while explicitly permitting `X-Offline-Sync: 1` item syncs so no customer debt entry is ever trapped or lost.
- **Early Renewal Stacking:** Renewing before expiry adds `+30 days` onto the *existing* `subscriptionExpiresAt` instead of overwriting from `now`, ensuring shopkeepers never lose paid days.
- **Duplicate Phone During Offline Customer Sync:** If a shopkeeper adds an existing customer's phone while offline, the server detects the conflict during `X-Offline-Sync: 1` and attaches the queued credit item to the existing customer document idempotently.
- **Zero-Stray Cloudinary Lifecycle & Offline Media Cache:** Customer avatars (`kirana_khata/customer_profiles`), shop photos (`kirana_khata/shop_photos`), and shop payment QRs (`kirana_khata/shop_qr_codes`) are compressed client-side, automatically destroyed on Cloudinary whenever replaced/removed/deleted, and cached in a dedicated `kiranakhata-media-v1` Service Worker cache for offline viewing.
- **Dynamic Client-Side UPI QR & Zero-Friction Customer Portal:** Subscription QR codes generate locally via `qrcode` directly from MongoDB `AdminConfig` (never hardcoded amounts), while customers check balances passwordlessly using only their mobile number with cached reopening, multi-shop selection, shop QR gallery download, and clean logout switching.
- **Dual Single / Bulk Quick-List with Zero-Cost Local Catalog:** 100 generic kirana items (8 categories, everyday spoken Telugu/Hindi/English + transliteration aliases, emoji icons) run completely in-memory with zero API calls while typing, capped top-6 autocomplete, and `localStorage` memory for custom items & last-used prices.
- **`$slice: -5` Settlement Proof vs. TTL Line-Item Cleanup Trade-off:** Instead of deleting the entire `Customer` document on ₹0 balance (losing proof), `Customer.settlementHistory` stays permanently capped at the last 5 settlements while only settled `Transaction` line items auto-expire via MongoDB sparse TTL after 30 days.
- **Grouped `tag`-Based Anti-Spam Web Push (₹0 VAPID):** Uses standard `web-push` in Next.js API routes + Service Worker (no separate server). Multiple item additions replace a single grouped notification (`tag: "kirana-items-<customerId>"`, `renotify: false`), full payments fire one instant receipt push, and reminders enforce a 3-day cooldown.

---

## 4. LinkedIn Post Hooks
- **Angle 1 (Real-World Problem + Zero Infra Cost):**
  - Built *KiranaKhata*, a digital credit ledger for neighborhood shops in English, Telugu & Hindi.
  - Why I skipped paid WhatsApp APIs and used localized `wa.me` Remind Queues + direct UPI deep links to keep recurring infra costs near ₹0.
  - How offline-first item queuing + strict online payments solved flaky shop internet without corrupting balances.
- **Angle 2 (System Design Deep Dive):**
  - Designing a tiny ledger that doesn't lose money: append-only `Transaction` records, server-side aggregation, UUID `clientTxId` idempotency, and MongoDB sparse TTL indexes for 30-day auto-cleanup.
- **Angle 3 (Security & Edge Cases):**
  - Implementing JWT revocation *without* Redis using `sessionVersion`, Edge middleware phone-guard redirects, and letting unsynced offline queues survive `402 Payment Required` plan expiry.

---

## 5. Interview Explanations

### 60-Second Pitch
> "I built **KiranaKhata**, a mobile-first PWA ledger for local kirana shops in India that supports English, Telugu, and Hindi. Shopkeepers often have spotty internet, so I designed an offline queue that lets them record credit items locally with a UUID `clientTxId` and auto-syncs idempotently to MongoDB once online — while strictly blocking payment settlements offline to prevent balance conflicts. Balances are never mutated directly; they're aggregated from an append-only `Transaction` collection, paid customers stay safe for 30 days via a MongoDB TTL index before auto-cleanup, and reminders run at ₹0 API cost through localized `wa.me` deep links. I also added OTP auth with `sessionVersion` revocation, server-side admin config, and direct UPI renewal stacking."

### 2-Minute Deep Dive (Walkthrough Points)
1. **Context:** Local shops needed fast, high-contrast, multi-language credit tracking without paying SaaS/SMS fees.
2. **Data Integrity:** Explain append-only `Transaction` schema, server-side `recalculateCustomerBalance()` aggregation, and why `deleteAt` TTL beats instant deletion.
3. **Resilience:** Walk through `pendingItemsQueue`, `clientTxId` idempotency, duplicate-phone attachment during sync, and the `X-Offline-Sync` grace rule on `402` expired plans.
4. **Auth & Ops:** Cover Brevo OTP hashing/rate-limiting/lockout, mandatory `/setup-phone` middleware guard, `sessionVersion` invalidation, and dynamic `AdminConfig` powering both UPI deep links and admin routing.

---

## 6. Resume Bullet Points (Copy-Paste Ready)
- Engineered **KiranaKhata**, a multi-language (EN/TE/HI) offline-capable PWA credit ledger using **Next.js App Router, TypeScript, Tailwind CSS, and MongoDB (Mongoose)** with sub-second customer search and ₹0-cost sequential `wa.me` billing reminders.
- Designed an **append-only transaction ledger** with server-side balance aggregation, UUID `clientTxId` idempotency for reliable offline-to-cloud syncing, and a sparse **MongoDB TTL index** for 30-day post-payment auto-cleanup.
- Hardened authentication and SaaS ops with **Brevo OTP verification**, bcrypt hashing, attempt lockouts, `sessionVersion`-based instant JWT revocation, Edge middleware phone-guard redirects, and `402` subscription gating that still allows queued offline credit items to sync safely.
- Built a server-side **Admin Console & dynamic UPI billing flow** supporting early-renewal day stacking, live fee/UPI configuration stored in MongoDB, and responsive mobile-first UX with animated cloud-save confirmation.
