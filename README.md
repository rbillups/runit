# UP Next: Pickup Basketball

**A shipped iOS app for discovering pickup basketball runs, RSVPing in real time, and coordinating at local courts.**

Available on the **Apple App Store** — search **Up Next: Pickup Basketball** on [App Store](https://apps.apple.com).

---

## Overview

Pickup basketball is fragmented: runs happen in group chats, courts are hard to discover, and nobody knows who is actually pulling up. **UP Next** solves that with a focused mobile experience — find courts near you, post a run, see who is going, and coordinate arrival without background tracking or noisy notifications.

I designed and built the full stack: React Native client, Supabase backend, Google Places–powered court discovery, and App Store–ready account safety features (reporting, deletion, legal pages).

---

## Product walkthrough

<p align="center">
  <img src="pictures/IMG_0944.PNG" alt="Home screen" width="220" />
  <img src="pictures/IMG_0945.PNG" alt="Nearby courts" width="220" />
</p>
<p align="center">
  <strong>Home</strong> — GPS or manual city search &nbsp;&nbsp;|&nbsp;&nbsp;
  <strong>Nearby courts</strong> — venues, distance, run activity
</p>

<p align="center">
  <img src="pictures/IMG_0946.PNG" alt="Post a run" width="220" />
  <img src="pictures/IMG_0947.PNG" alt="Court detail and RSVP" width="220" />
</p>
<p align="center">
  <strong>Post a run</strong> — schedule and invite hoopers &nbsp;&nbsp;|&nbsp;&nbsp;
  <strong>Court detail</strong> — RSVP, share, manual check-in
</p>

| Capability | What it does |
|------------|--------------|
| Court discovery | Surfaces nearby basketball courts via GPS or manual city/ZIP search |
| Run posting | Users create timed runs at a specific court; multiple runs per court supported |
| Live RSVP | **Going** / **Maybe** status with realtime attendee updates |
| Manual check-in | **I'm Here** flow when a user arrives — no geofencing or background location |
| Share & invite | Native share sheet after posting a run or from run detail |
| Auth & profiles | Email sign-up, username setup, session-gated RSVP and run creation |
| Trust & safety | Report runs/users, in-app account deletion, privacy/terms/support links |

Location is **when-in-use only**. The app does not track users in the background.

---

## Engineering highlights

**Client architecture**
- Expo 54 + React Native with file-based routing ([Expo Router](https://docs.expo.dev/router/introduction/))
- Typed routes, shared design system (`runItTheme`), reusable court/run components
- Auth context with deferred actions (e.g. prompt sign-in, then complete RSVP)
- Realtime subscriptions on `runs` and `rsvps` for live court activity

**Backend & data**
- Supabase: Postgres, Row Level Security, Auth, Realtime
- Courts upserted from Google Places with dedupe on `(source, source_place_id)`
- Runs tied to `court_id`; RSVPs tied to `run_id` with going/maybe status
- Migrations for RSVP status, duplicate-run prevention, reports, and account deletion requests

**Edge functions (server-side only secrets)**
- `discover-courts` — Google Places search, court enrichment, photo metadata
- `place-photo` — short-lived photo URL proxy (keys never in the mobile app)
- `geocode-location` — manual city/ZIP → coordinates
- `delete-account` — service-role deletion of profile, runs, RSVPs, and auth user

**App Store readiness**
- Account deletion, user reporting, privacy policy / terms / support (GitHub Pages)
- Light-mode UI, empty states, share-after-create flow
- EAS Build + iOS submission (`com.keyshawn.upnext`)

---

## Tech stack

| Layer | Technologies |
|-------|----------------|
| Mobile | Expo 54, React Native, TypeScript, Expo Router |
| Backend | Supabase (Postgres, Auth, Realtime, Edge Functions) |
| Maps & venues | Google Places API (server-side) |
| Build & deploy | EAS Build, EAS Submit |
| Legal pages | GitHub Pages (`docs/`) |

---

## Repository layout

```
app/                 Screens and navigation (Expo Router)
components/          UI: court cards, RSVP, images, reporting
services/            Supabase clients, courts, runs, auth, location
supabase/
  functions/         Edge functions (discovery, photos, geocoding, deletion)
  migrations/        SQL schema and RLS policies
constants/           Theme tokens, legal URLs
docs/                Privacy, terms, support (published to GitHub Pages)
```

---

## Running locally

**Prerequisites:** Node 18+, npm, iOS Simulator or Expo Go

```bash
git clone https://github.com/rbillups/runit.git
cd runit
npm install
```

Create `.env` in the project root:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

```bash
npx expo start
```

Google Places API keys and the Supabase service role key live in **Edge Function secrets only** — not in the Expo app.

**Production build:**

```bash
npx eas build --platform ios --profile production
npx eas submit --platform ios
```

**Database & functions:**

```bash
# Apply migrations in supabase/migrations/
supabase functions deploy discover-courts place-photo geocode-location delete-account
```

Enable Supabase Realtime on `runs` and `rsvps` for live RSVP updates.

---

## Links

| | |
|--|--|
| **iOS** | [App Store](https://apps.apple.com) — search *Up Next: Pickup Basketball* |
| **Privacy** | https://rbillups.github.io/runit/privacy |
| **Terms** | https://rbillups.github.io/runit/terms |
| **Support** | https://rbillups.github.io/runit/support |
| **Contact** | saintkeyproducts@gmail.com |

---

## License

Private project. All rights reserved.
