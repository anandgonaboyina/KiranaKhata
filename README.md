# KiranaKhata

A minimal, mobile-first, multi-language (**English / తెలుగు / हिन्दी**) PWA credit & advance ledger for local kirana shops. Built with **Next.js 15 (App Router)**, **Tailwind CSS v4**, **MongoDB (Mongoose)**, and **Brevo REST API**.

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Environment variables**
   All environment configuration lives in a single `.env` file (pointing to the separate `kirana_khata` database name):
   - `MONGODB_URI` — MongoDB connection string pointing to `/kirana_khata`
   - `MONGODB_DB_NAME` — `kirana_khata`
   - `JWT_SECRET` — Strong random string (never share or commit)
   - `BREVO_API_KEY` — Brevo REST API key
   - `BREVO_SENDER_EMAIL` — Verified sender email in Brevo
   - `BREVO_SENDER_NAME` — `KiranaKhata`
   - `DEFAULT_ADMIN_PHONE` — Server-only fallback admin phone number (never prefix with `NEXT_PUBLIC_`)
   - `DEFAULT_ADMIN_PASSWORD` — Server-only default admin password
   - `CLOUDINARY_URL` — Optional Cloudinary connection string for customer/shop/QR photos
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` *(optional)* — Public key for ₹0 Web Push alerts
   - `VAPID_PRIVATE_KEY` *(optional)* — Private key for ₹0 Web Push alerts (keep strictly server-side)
   - `VAPID_SUBJECT` *(optional)* — e.g., `mailto:you@example.com`

   Generate VAPID keys anytime with:
   ```bash
   npx web-push generate-vapid-keys
   ```

3. **Run development server**
   ```bash
   npm run dev
   ```

4. **Production build & verify**
   ```bash
   npm run build
   npm start
   ```

## Developer Profile Photo
Drop your circular avatar photo at:
```
public/images/dev-profile.png
```
If the file is not present yet, the `/about` page cleanly falls back to an initials placeholder (`GA`).

## Project Structure
```text
src/
├── app/
│   ├── api/
│   │   ├── admin/          # AdminConfig settings & shop subscription actions
│   │   ├── auth/           # Register, OTP verify/resend, login, setup-phone, reset, me, logout
│   │   ├── billing/info/   # Authenticated public billing config reader
│   │   ├── customers/      # CRUD, transactions, and remind-queue endpoints
│   │   ├── shop/language/  # Persistent preferredLanguage endpoint
│   │   └── transactions/   # Edit & delete entry with balance recalculation
│   ├── admin/              # Admin Console
│   ├── about/              # About Developer page
│   ├── customers/[id]/     # Customer detail ledger
│   ├── dashboard/          # Main shopkeeper ledger dashboard
│   ├── forgot-password/
│   ├── login/
│   ├── register/
│   ├── setup-phone/
│   ├── subscription/       # Always-accessible plan & UPI renewal screen
│   ├── verify-otp/
│   ├── error.tsx
│   ├── loading.tsx
│   └── not-found.tsx
├── components/
│   ├── about/
│   ├── layout/
│   ├── ledger/
│   ├── modals/
│   ├── pwa/
│   └── ui/
├── lib/                    # db, auth, admin-config, api-guards, mailer, i18n, offline-queue, validators
├── models/                 # AdminConfig, Shop, Customer, Transaction
├── types/                  # Shared TypeScript interfaces
└── middleware.ts           # Edge route & mandatory phone guard
```

## Key Documents
- [`FEATURES.md`](./FEATURES.md) — Complete feature list for `v1.0.0`.
- [`PROJECT_PITCH.md`](./PROJECT_PITCH.md) — Architecture story, edge cases, LinkedIn hooks, interview pitches, and resume bullets.
