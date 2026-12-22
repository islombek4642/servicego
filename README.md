# Service Go

Local services & home help marketplace MVP built with **Expo (Expo Router)**, **Supabase**, and **Vercel**.

## Features

- **3 Languages (`uz`, `ru`, `en`)**: Stored in separate JSON files ([locales/uz.json](locales/uz.json), [locales/ru.json](locales/ru.json), [locales/en.json](locales/en.json)) with instant switching and persistence.
- **Mobile-first Responsive UI**: Works on web browsers (desktop & mobile) and native iOS/Android via Expo.
- **Client Flow**: Search providers, filter by service category (`plumbing`, `electrical`, `computer`, `cleaning`, `appliance`, `handyman`) and district, view ratings/reviews, and submit booking requests.
- **Provider Flow**: Register or update a specialist profile, toggle availability, and manage incoming requests (`pending` → `accepted` → `in_progress` → `completed`).
- **Supabase + Demo Mode**: Automatically connects to Supabase when `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are set; runs in interactive local Demo Mode otherwise.

## Quick Start

```bash
npm install
npm run web
```

## Supabase Setup

1. Create a Supabase project and run [supabase/migrations/001_initial_schema.sql](supabase/migrations/001_initial_schema.sql) in the SQL Editor.
2. Optionally run [supabase/seed.sql](supabase/seed.sql) for initial providers.
3. Copy `.env.example` to `.env` and fill in your project URL and publishable/anon key.

## Vercel Web Deployment

`vercel.json` is preconfigured:
- Build Command: `npx expo export --platform web`
- Output Directory: `dist`
- SPA rewrites to `/index.html`

## Expo Mobile

```bash
npm run start
```
Scan the QR code with Expo Go or run `npm run android` / `npm run ios`.

