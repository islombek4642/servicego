# Service Go — Track 1: Core Product & Production Hardening Design

**Date:** 2026-12-29  
**Status:** Draft (awaiting approval)  
**Business Model:** Free lead-gen at launch (audience building; monetization/boosts deferred)

---

## 1. Intent & Why

Service Go is currently an Expo + Supabase + Vercel MVP with working search, filters, booking requests, order chat, reviews, and 3-language (`uz`, `ru`, `en`) support. To launch it as a real production product for free lead-gen in Uzbekistan, it needs real-time order/chat updates, notifications, specialist verification & moderation, legal/store-compliance pages, web SEO/analytics wiring, and automated tests.

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Real-time updates & notifications:** Clients and providers receive live updates on `service_requests` and `order_messages` via Supabase Realtime, plus local/push notifications via `expo-notifications`.
- **Admin & moderation:** Admins can review pending provider verifications (`verification_status = 'pending'`) and user reports directly inside `/admin`, backed by Supabase RLS.
- **Trust & store compliance:** 3-language Privacy Policy (`/legal/privacy`) and Terms of Service (`/legal/terms`) linked from Profile and Auth flows, plus user reporting on provider profiles.
- **Web SEO & analytics:** Complete meta/OG tags and JSON-LD in `app/+html.tsx`, `public/robots.txt` and `public/sitemap.xml`, and env-driven GA4 / PostHog initialization (`EXPO_PUBLIC_GA_ID`, `EXPO_PUBLIC_POSTHOG_KEY`).
- **Automated verification:** Unit test suite covering core utilities (`phone`, `geo`, `locations`, `analytics`) with `npm test` and clean `npx tsc --noEmit`.

### Non-Goals (Deferred)
- Payment gateway / escrow integration (Payme, Click, Uzum) — deferred until after free lead-gen traction.
- SMS OTP via Eskiz.uz / PlayMobile — deferred; existing email/password auth remains primary.
- Paid `is_featured` checkout flow — schema stays intact, no checkout UI yet.

### Anti-Goals
- Breaking Demo Mode (the app must continue working cleanly without Supabase env vars).
- Adding heavy native dependencies that break `expo export --platform web`.

## 3. Approaches Considered

- **Approach A (Selected) — Rapid Production Lead-Gen:** Keep email/password auth, add Supabase Realtime + `expo-notifications`, add `/admin` + `004_admin_and_reports.sql`, add `/legal/*` pages, wire SEO + analytics in `+html.tsx`, and add Jest unit tests. Ships immediately with zero external SMS/payment dependencies.
- **Approach B — SMS OTP-First:** Replace/augment auth with Eskiz.uz SMS OTP via Supabase Edge Functions. Rejected for now because it blocks launch on external SMS provider credentials and billing.
- **Approach C — Minimal Hardening:** Only legal pages, SEO, and tests without Realtime or `/admin`. Rejected because manual DB verification and stale order/chat state are unacceptable in production.

## 4. Architecture & File Plan

### 4.1 Real-time & Notifications
- **Files:** `lib/notifications.ts` (new), `lib/store.tsx` (updated), `app.json` (add `expo-notifications` plugin if installed via `npx expo install`).
- **Behavior:**
  - `lib/store.tsx` subscribes to `supabase.channel('service-go-live')` on `service_requests` (insert/update for current client or provider) and `order_messages` (insert for active requests), updating React state immediately and triggering `notifyLocal(...)`.
  - `lib/notifications.ts` requests notification permissions gracefully on iOS/Android, no-ops safely on web/unsupported environments, and schedules immediate local notifications for new requests, status changes, and incoming chat messages.

### 4.2 Admin & Moderation
- **Migration:** `supabase/migrations/004_admin_and_reports.sql`
  - Extend `profiles.role` check constraint to `('client', 'provider', 'both', 'admin')`.
  - Create `public.reports` table (`id`, `reporter_id`, `provider_id`, `request_id`, `reason`, `details`, `status` in `'open' | 'resolved' | 'dismissed'`, `created_at`) with RLS: authenticated users can insert their own reports; admins can select/update all reports.
  - Add admin RLS policy on `providers` so `profiles.role = 'admin'` can update `is_verified` and `verification_status`.
- **UI & Store:**
  - `lib/types.ts`: add `UserRole` (`'client' | 'provider' | 'both' | 'admin'`) to `UserSession` and `Report` interface.
  - `lib/store.tsx`: fetch `profiles.role` into `session.role`; expose `reports`, `submitReport`, `verifyProvider(providerId, status)`, and `resolveReport(reportId, status)` (with Demo Mode support).
  - `app/admin.tsx` + `app/_layout.tsx`: Admin dashboard screen listing pending provider verifications (approve/reject) and open reports (resolve/dismiss). Linked from `app/(tabs)/profile.tsx` when `session.role === 'admin' || session.isDemo`.
  - `app/provider/[id].tsx`: add a discreet "Report" action opening a reason modal connected to `submitReport`.

### 4.3 Legal & Store Compliance
- **Files:** `app/legal/privacy.tsx`, `app/legal/terms.tsx`, `locales/{uz,ru,en}.json`, `app/(tabs)/profile.tsx`, `components/AuthModal.tsx`.
- **Behavior:** Clean, readable legal screens localized in `uz`, `ru`, `en` covering data collection, Supabase storage, specialist verification, and lead-gen marketplace terms, linked from Profile settings and Auth signup.

### 4.4 Web SEO & Analytics
- **Files:** `app/+html.tsx`, `public/robots.txt`, `public/sitemap.xml`, `.env.example`.
- **Behavior:**
  - `app/+html.tsx` adds `<meta name="description">`, OpenGraph (`og:title`, `og:description`, `og:type`, `og:url`), Twitter card tags, `theme-color`, `WebApplication` JSON-LD, and conditional `<script>` loaders when `EXPO_PUBLIC_GA_ID` or `EXPO_PUBLIC_POSTHOG_KEY` are defined.
  - `public/robots.txt` and `public/sitemap.xml` for search indexing.

### 4.5 Automated Tests
- **Files:** `jest.config.js` (or `package.json` jest config), `__tests__/phone.test.ts`, `__tests__/geo.test.ts`, `__tests__/locations.test.ts`, `__tests__/analytics.test.ts`.
- **Behavior:** `npm test` runs unit tests cleanly alongside `npx tsc --noEmit` and `npx expo export --platform web`.

