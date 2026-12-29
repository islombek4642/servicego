# Service Go Track 1: Core Product & Production Hardening Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Harden the Service Go Expo + Supabase + Vercel MVP into a production-ready free lead-gen application with real-time updates, local/push notifications, admin verification/moderation, 3-language legal pages, web SEO/analytics, and automated unit tests.

**Architecture:** Keep the existing Expo Router + `AppDataProvider` (`lib/store.tsx`) architecture and Demo Mode fallback intact. Add a dedicated notifications helper (`lib/notifications.ts`), Supabase Realtime subscriptions inside `lib/store.tsx`, a Supabase migration (`004_admin_and_reports.sql`) + `/admin` moderation screen, `/legal/*` routes, SEO/analytics tags in `app/+html.tsx`, and Jest unit tests for core utilities.

**Tech Stack:** Expo `~58.1.4`, Expo Router `~58.1.1`, React Native `0.88.2`, TypeScript `~6.0.3`, Supabase JS `^2.121.0`, `expo-notifications`, Jest.

**Spec:** [docs/superpowers/specs/2026-12-29-track1-production-core-design.md](../../specs/2026-12-29-track1-production-core-design.md)

## Global Constraints

- Expo SDK ~58: install any new Expo packages with `npx expo install <pkg>` (never raw `npm install <pkg>` for Expo modules).
- Demo Mode must continue working without `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
- Web export (`npx expo export --platform web`) and TypeScript (`npx tsc --noEmit`) must pass cleanly.
- All user-facing strings must be localized in `locales/uz.json`, `locales/ru.json`, and `locales/en.json`.
- No payment gateway or SMS OTP integration in this track.

## Review Focus

- **Web/Expo Go notification fallback:** `lib/notifications.ts` must never throw on web or when notification permissions are denied; it must return `false` / no-op gracefully.
- **Realtime duplicate events:** Supabase Realtime inserts/updates arriving for actions just triggered by the local client must deduplicate by `id` in `requests` and `orderMessages` state.
- **Non-admin access to `/admin`:** If a signed-in non-admin user navigates directly to `/admin`, the screen must block moderation actions and show an access-denied state.
- **Empty/malformed analytics env vars:** When `EXPO_PUBLIC_GA_ID` or `EXPO_PUBLIC_POSTHOG_KEY` are unset or empty, `app/+html.tsx` must not emit broken `<script>` tags.
- **Phone & Geo boundary inputs:** `openPhoneCall('')` and `getDistanceKm(0, 0, 0, 0)` must return predictable, non-NaN results.

---

### Task 1: Automated Test Setup & Core Utility Unit Tests

**Files:**
- Modify: `package.json`
- Create: `jest.config.js`
- Create: `__tests__/phone.test.ts`
- Create: `__tests__/geo.test.ts`
- Create: `__tests__/locations.test.ts`
- Create: `__tests__/analytics.test.ts`

**Interfaces:**
- Consumes: `openPhoneCall(phone: string)` from `lib/phone.ts`; `getDistanceKm(lat1, lon1, lat2, lon2)` from `lib/geo.ts`; `getDistrictLabel(id, lang)`, `getRegionLabel(id, lang)`, `findRegionByDistrict(id)` from `lib/locations.ts`; `trackEvent(name, props)` from `lib/analytics.ts`.
- Produces: Working `npm test` script and baseline test suite.

- [ ] **Step 1: Install Jest & TypeScript test runner**
  Run: `npm install --save-dev jest @types/jest ts-jest`

- [ ] **Step 2: Create `jest.config.js` and add `"test": "jest"` to `package.json`**
  Configure `ts-jest` with `moduleNameMapper: { '^@/(.*)$': '<rootDir>/$1' }` and mock `react-native` `Platform` / `Linking` inside tests as needed.

- [ ] **Step 3: Write unit tests in `__tests__/phone.test.ts`, `__tests__/geo.test.ts`, `__tests__/locations.test.ts`, `__tests__/analytics.test.ts`**
  Cover normal cases + edge cases from Review Focus (`openPhoneCall('')`, `getDistanceKm(0,0,0,0)`, unknown district fallback, web `gtag`/`posthog` forwarding).

- [ ] **Step 4: Run tests**
  Run: `npm test`
  Expected: All test suites PASS.

---

### Task 2: Notifications Helper & Supabase Realtime Subscriptions

**Files:**
- Create: `lib/notifications.ts`
- Modify: `lib/store.tsx`
- Modify: `app.json`

**Interfaces:**
- Produces: `requestNotificationPermissions(): Promise<boolean>` and `notifyLocal(title: string, body: string): Promise<void>` in `lib/notifications.ts`.
- Consumes: `supabase` from `lib/supabase.ts`.

- [ ] **Step 1: Install `expo-notifications`**
  Run: `npx expo install expo-notifications`

- [ ] **Step 2: Write `lib/notifications.ts`**
  Implement `requestNotificationPermissions()` and `notifyLocal(title, body)` with `Platform.OS === 'web'` guard and try/catch so denied permissions or unsupported environments never throw.

- [ ] **Step 3: Add Supabase Realtime channel in `lib/store.tsx`**
  Subscribe to `postgres_changes` on `service_requests` (`INSERT`, `UPDATE`) and `order_messages` (`INSERT`) when `isSupabaseLive` is true. Deduplicate by `id` before updating state, trigger `notifyLocal` on incoming changes from other users, and unsubscribe cleanly on unmount.

- [ ] **Step 4: Verify typecheck**
  Run: `npx tsc --noEmit`
  Expected: Exit 0.

---

### Task 3: Admin & Moderation Migration, Store Actions, `/admin` Screen, and Report Flow

**Files:**
- Create: `supabase/migrations/004_admin_and_reports.sql`
- Modify: `lib/types.ts`
- Modify: `lib/store.tsx`
- Create: `app/admin.tsx`
- Modify: `app/_layout.tsx`
- Modify: `app/(tabs)/profile.tsx`
- Modify: `app/provider/[id].tsx`
- Modify: `locales/uz.json`, `locales/ru.json`, `locales/en.json`

**Interfaces:**
- Produces: `UserRole`, `Report`, `ReportStatus` in `lib/types.ts`; `reports`, `submitReport`, `verifyProvider`, `resolveReport` in `useAppData()`.

- [ ] **Step 1: Create `supabase/migrations/004_admin_and_reports.sql`**
  Extend `profiles.role` check to `('client', 'provider', 'both', 'admin')`, create `public.reports` table with RLS, and add admin update policy on `public.providers`.

- [ ] **Step 2: Update `lib/types.ts` and `lib/store.tsx`**
  Add `role?: UserRole` to `UserSession`, `Report` interface, fetch `profiles.role` during bootstrap/signIn, and implement `submitReport`, `verifyProvider`, `resolveReport` (both Supabase and Demo Mode).

- [ ] **Step 3: Build `app/admin.tsx` and wire routes**
  Register `admin` in `app/_layout.tsx`, add Admin Panel button in `app/(tabs)/profile.tsx` (visible for `session.role === 'admin' || session.isDemo`), and add "Report" modal on `app/provider/[id].tsx`.

- [ ] **Step 4: Add `admin` and `report` translations to `locales/{uz,ru,en}.json`**

- [ ] **Step 5: Verify typecheck**
  Run: `npx tsc --noEmit`
  Expected: Exit 0.

---

### Task 4: Legal Pages (`/legal/privacy`, `/legal/terms`)

**Files:**
- Create: `app/legal/privacy.tsx`
- Create: `app/legal/terms.tsx`
- Modify: `app/_layout.tsx`
- Modify: `app/(tabs)/profile.tsx`
- Modify: `components/AuthModal.tsx`
- Modify: `locales/{uz,ru,en}.json`

- [ ] **Step 1: Create `app/legal/privacy.tsx` and `app/legal/terms.tsx`**
  Render localized legal sections in `uz`, `ru`, `en` with a back header and `ResponsiveContainer`.

- [ ] **Step 2: Register `legal/privacy` and `legal/terms` in `app/_layout.tsx` and link them from `profile.tsx` and `AuthModal.tsx`**

- [ ] **Step 3: Verify typecheck**
  Run: `npx tsc --noEmit`
  Expected: Exit 0.

---

### Task 5: Web SEO, OpenGraph, JSON-LD, and Analytics Wiring

**Files:**
- Modify: `app/+html.tsx`
- Create: `public/robots.txt`
- Create: `public/sitemap.xml`
- Modify: `.env.example`

- [ ] **Step 1: Update `app/+html.tsx`**
  Add meta description, keywords, theme-color, OpenGraph + Twitter tags, `WebApplication` JSON-LD script, and conditional GA4 (`EXPO_PUBLIC_GA_ID`) / PostHog (`EXPO_PUBLIC_POSTHOG_KEY`) initialization scripts.

- [ ] **Step 2: Create `public/robots.txt` and `public/sitemap.xml`, update `.env.example`**

- [ ] **Step 3: Full Track 1 Verification**
  Run: `npx tsc --noEmit; npm test; npx expo export --platform web`
  Expected: All 3 commands exit 0 with no errors.

