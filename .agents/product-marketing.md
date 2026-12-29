# Service Go — Product Marketing Context

**Updated:** 2026-12-29  
**Product:** Service Go (`https://servicego.uz` / Expo Web, iOS, Android)  
**Stage:** Production-ready Free Lead-Gen Launch (0% commission)  
**Languages:** Uzbek (`uz`), Russian (`ru`), English (`en`)

## 1. Value Proposition
Service Go connects homeowners and renters in Uzbekistan with verified local specialists (plumbing, electrical, computer repair, cleaning, appliance repair, handyman) across 14 regions — with transparent starting hourly rates in UZS, real client reviews, direct phone/in-app booking, and order chat.

## 2. Two-Sided ICP
- **Demand (Clients):** Urban homeowners, renters, and small offices in Tashkent and regional centers (ages 22–50) who need a reliable specialist today without guessing prices or calling 10 dead numbers on classifieds.
- **Supply (Specialists):** Independent plumbers, electricians, IT technicians, appliance repair pros, and cleaners looking for steady local leads without paying upfront listing fees or per-lead commissions at launch.

## 3. Core Differentiators (Observed in Product)
- District-level filtering across Uzbekistan (`data/regions.json`) + GPS distance sorting (`nearbySort`).
- Verified specialist badge workflow (`verification_status` + `/admin` moderation).
- Order-scoped chat + photo attachment + agreed price tracking (`order_messages`, `agreed_price_uzs`).
- 3-language UI (`uz`, `ru`, `en`) with instant switching and dark/light + brand accent themes.

## 4. Brand Voice
Direct, practical, respectful, local. Avoids hype and corporate fluff. Speaks in clear Uzbek and Russian everyday terms (*usta, tuman, soatlik narx, kafolat*).

## 5. Tracked Funnel Events (`lib/analytics.ts`)
`search_used`, `filter_applied`, `provider_viewed`, `call_tapped`, `booking_submitted`, `pro_registered`, `review_submitted`.
