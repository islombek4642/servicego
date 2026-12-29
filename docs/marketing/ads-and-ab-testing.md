# Service Go — Paid Ads, Ad Creatives & A/B Testing Plan

**Current Baseline Metrics Status:**
- Baseline CTR: `MISSING`
- Baseline Landing-to-Booking CVR: `MISSING`
- Target CAC (Client Lead / Pro Signup): `MISSING`
*(Populate these after connecting `EXPO_PUBLIC_GA_ID` / `EXPO_PUBLIC_POSTHOG_KEY` and collecting the first 7 days of traffic.)*

---

## 1. Channel & Budget Split (Initial Test Phase)
For a free lead-gen launch in Tashkent & major regions:
- **50% Meta (Instagram Reels & Stories):** Visual problem-solution hooks for homeowners + separate ad set for specialists (`/become-pro`).
- **30% Telegram Ads / Local Channel Placements:** High-trust local Tashkent/district channels and master communities.
- **20% Google Search Ads:** Exact/phrase match high-intent queries (*"santexnik toshkent"*, *"elektrik chaqirish"*, *"вызов сантехника ташкент"*).

**Kill / Scale Rules (Wait for statistical signal before judging):**
- Pause an ad set if 0 `booking_submitted` or `pro_registered` events occur after 2x target CPA spend (once target CPA is set).
- Separate UTM tags on every campaign (`?utm_source=instagram&utm_medium=paid&utm_campaign=tashkent_plumbing`) — `lib/analytics.ts` captures these automatically.

---

## 2. Ad Creatives (Ready to Launch)

### Meta / Instagram — Demand (Mijozlar, `uz`)
- **Primary Text:** Uyda kran oqyaptimi yoki rozetka ishlamayaptimi? Tanish-bilishdan usta so'rab vaqt yo'qotmang. Service Go da tumaningizdagi tasdiqlangan ustalarning narxi, reytingi va sharhlarini ko'rib, 1 daqiqada buyurtma bering.
- **Headline:** Tumaningizdagi tasdiqlangan ustalar
- **CTA:** Buyurtma berish

### Meta / Instagram — Supply (Ustalar, `uz`)
- **Primary Text:** O'z tumaningizdan doimiy mijozlar oling. Service Go da usta profili oching — hozir barcha buyurtmalar 0% komissiya bilan, to'g'ridan-to'g'ri mijoz bilan bog'lanasiz.
- **Headline:** Ustalar uchun bepul buyurtmalar
- **CTA:** Profil ochish

### Google Search RSA (`uz` / `ru`)
- **Headlines (<=30 chars):**
  - `Toshkentda ishonchli ustalar`
  - `Santexnik va elektrik 15 daq`
  - `Aniq soatlik narxlar UZS da`
  - `Вызов мастера в Ташкенте`
- **Descriptions (<=90 chars):**
  - `Tuman bo'yicha tasdiqlangan ustalarni toping, narxni ko'ring va onlayn buyurtma bering.`
  - `Проверенные сантехники, электрики и ремонт техники с отзывами и чатом.`

---

## 3. A/B Testing Backlog (Tied to `lib/analytics.ts`)

1. **Test 1 — Hero CTA & Trust Strip vs Search-Only**
   - *Hypothesis:* Because new visitors hesitate to book without trust signals, showing the verified pro count and "0% commission" trust strip above the search bar will increase `provider_viewed` rate by >=15%.
   - *Primary Metric:* `provider_viewed` per session. *Guardrail:* Bounce rate / time to first search (`search_used`).

2. **Test 2 — Guest Booking vs Auth-Gated Booking**
   - *Hypothesis:* Requiring sign-up before submitting a booking (`AuthModal`) causes drop-off on mobile; allowing phone-only booking with optional account creation will increase `booking_submitted` by >=25%.
   - *Primary Metric:* `booking_submitted` / `provider_viewed`. *Guardrail:* Spam/fake request rate in `/admin`.

3. **Test 3 — Default Brand Accent (`cobalt` vs `amber`)**
   - *Hypothesis:* Cobalt Blue (`#2563EB`) signals higher reliability for home/IT services than Amber (`#D97706`) and will yield higher `call_tapped` + `booking_submitted` conversion.
   - *Primary Metric:* `booking_submitted` + `call_tapped`.

4. **Test 4 — Supply Landing Copy (`0% commission` vs `Clients in your district`)**
   - *Hypothesis:* Leading with local district demand ("Chilonzor va Yunusobodda mijozlar kutmoqda") will outperform generic "0% commission" on `pro_registered` conversion.
   - *Primary Metric:* `pro_registered` per `/become-pro` visit.

