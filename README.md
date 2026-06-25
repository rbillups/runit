# RUNIt

**RUNIt helps people discover nearby pickup basketball courts, create runs, and RSVP so hoopers can see who is pulling up.**

---

## Why I Built This

Pickup basketball is usually coordinated in group chats and word of mouth. Courts are hard to find if you are new to an area, and it is easy to show up when nobody else planned to play. I built RUNIt to centralize that flow: discover courts near you, post a time, and let others RSVP with **Going** or **Maybe** — without background location tracking or automatic geofencing.

---

## Screenshots

<p align="center">
  <img src="pictures/IMG_0944.PNG" alt="Home screen — find runs near you" width="220" />
  <img src="pictures/IMG_0945.PNG" alt="Nearby courts list with distance and activity" width="220" />
</p>
<p align="center">
  <strong>Home</strong> — GPS or manual city entry &nbsp;&nbsp;|&nbsp;&nbsp;
  <strong>Nearby courts</strong> — distance-sorted venues and run activity
</p>

<p align="center">
  <img src="pictures/IMG_0946.PNG" alt="Create a run with date and time" width="220" />
  <img src="pictures/IMG_0947.PNG" alt="Court detail with RSVP actions" width="220" />
</p>
<p align="center">
  <strong>Post a run</strong> — date/time selection at a court &nbsp;&nbsp;|&nbsp;&nbsp;
  <strong>Court detail</strong> — RSVP, share, and manual check-in
</p>

---

## Features

| Feature | Status |
|---------|--------|
| **Nearby courts** | Discover basketball venues via GPS or manual city/ZIP search |
| **Distance-based discovery** | Courts sorted by miles from the user’s coordinates |
| **Court details** | Name, type, address, photos (via server-side Google Places proxy), active/upcoming runs |
| **Run creation** | Authenticated users post a run at a court with date and time |
| **RSVPs** | **Going** / **Maybe** on runs; live attendee counts update via Supabase Realtime |
| **Date/time selection** | Native date/time picker on the create-run screen |
| **Location permissions** | Foreground-only GPS (`expo-location`); fallback manual geocoding when permission is denied |
| **Auth & profiles** | Email sign-up/sign-in, username setup, session-gated RSVP and run creation |
| **Share** | Native share sheet after posting a run and from run detail |
| **Manual check-in** | **I'm Here** screen — user-initiated, not location-verified |
| **Reporting & account deletion** | Report runs/users; delete account (edge function with DB fallback) |
| **Legal pages** | Privacy, terms, and support content in `docs/` (GitHub Pages–ready) |

Location is **when-in-use only**. The app does not track users in the background.

---

## Tech stack

| Layer | Technologies |
|-------|----------------|
| **Mobile** | React Native 0.81, Expo 54, Expo Router 6, TypeScript |
| **UI** | React Navigation, `react-native-safe-area-context`, `@react-native-community/datetimepicker`, Expo Image / Haptics / Clipboard |
| **Backend** | Supabase (Postgres, Auth, Realtime, Edge Functions) |
| **Venue data** | Google Places API (server-side only, via Edge Functions) |
| **Build** | EAS Build / Submit (`eas.json`, `app.json`) |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Expo app (React Native + Expo Router)                  │
│  app/ · components/ · services/ · contexts/             │
└───────────────┬─────────────────────────────────────────┘
                │ EXPO_PUBLIC_SUPABASE_URL + anon key
                │ supabase-js (auth, queries, realtime, invoke)
                ▼
┌─────────────────────────────────────────────────────────┐
│  Supabase                                               │
│  · Postgres: courts, runs, rsvps, profiles, reports     │
│  · Row Level Security on public tables                  │
│  · Realtime channels on `runs` and `rsvps`              │
│  · Edge Functions (Deno):                               │
│      discover-courts · place-photo · geocode-location   │
│      delete-account                                     │
└───────────────┬─────────────────────────────────────────┘
                │ GOOGLE_PLACES_API_KEY, SERVICE_ROLE_KEY
                ▼
         Google Places API
```

**Mobile app** — File-based screens under `app/` call service modules in `services/`. `AuthProvider` (`contexts/auth-context.tsx`) holds session state and runs deferred actions after sign-in (e.g. complete an RSVP that required auth).

**Supabase backend** — Courts are upserted from Google Places with dedupe on `(source, source_place_id)`. Runs reference `court_id`; RSVPs reference `run_id` with `going` | `maybe` status. SQL migrations live in `supabase/migrations/`.

**Realtime** — `subscribeToRuns` and `subscribeToRsvps` in `services/live-runs.ts` refresh court and run screens when data changes (requires Realtime enabled on those tables in the Supabase dashboard).

**Location** — `services/location.ts` requests foreground GPS via `expo-location`. Manual search uses the `geocode-location` edge function. Court discovery calls `discover-courts`, which merges Places results with existing DB rows.

---

## Project structure

```
app/                    Expo Router screens (home, courts, runs, auth, check-in)
components/             Reusable UI (court cards, RSVP, images, reporting)
constants/              Theme tokens (runItTheme), legal URLs (appLinks)
contexts/               AuthProvider and session helpers
services/               Supabase client, courts/runs API, auth, location, reports
utils/                  Distance, run visibility, share helpers
supabase/
  functions/            Edge functions (discovery, photos, geocoding, deletion)
  migrations/           Postgres schema and RLS policies
docs/                   Privacy policy, terms, support (static markdown)
pictures/               README screenshots
assets/                 App icon, splash, fonts
```

---

## Local setup

**Prerequisites:** Node.js 18+, npm, iOS Simulator / Android emulator / Expo Go

```bash
git clone https://github.com/rbillups/runit.git
cd runit
npm install
cp .env.example .env
```

Edit `.env` with your Supabase project URL and **anon (publishable) key**:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_or_publishable_key
```

```bash
npx expo start
```

Press `i` for iOS Simulator, `a` for Android, or scan the QR code in Expo Go.

**Backend setup (your own Supabase project):**

1. Apply SQL in `supabase/migrations/`.
2. Deploy edge functions: `discover-courts`, `place-photo`, `geocode-location`, `delete-account`.
3. Set Edge Function secrets: `GOOGLE_PLACES_API_KEY`; `SUPABASE_SERVICE_ROLE_KEY` for `delete-account`.
4. Enable Realtime on `runs` and `rsvps`.

**Useful scripts:**

```bash
npm run ios       # Open iOS simulator
npm run android   # Open Android emulator
npm run lint      # ESLint
```

**Production builds (optional):** `npx eas build --platform ios --profile production`

---

## What I Learned / Engineering Decisions

**Keep API keys off the client.** Google Places keys and the Supabase service-role key are read only inside Edge Functions. The Expo app uses `EXPO_PUBLIC_*` for the Supabase URL and anon key, which is the intended public client surface.

**Edge function as discovery boundary.** `discover-courts` upserts Places results into Postgres and returns merged court rows. That gives a stable `court_id` for runs and avoids exposing Places quotas or keys to every install.

**Realtime over polling.** Court list, court detail, run detail, and check-in screens subscribe to `runs` and `rsvps` changes instead of refetching on a timer.

**Auth-gated writes with deferred completion.** RSVP and create-run require a session. If the user is not signed in, `AuthProvider` stores a pending action and resumes it after login or username setup — so the flow does not lose context.

**Manual check-in by design.** **I'm Here** is a deliberate tap, not geofence verification. That keeps the privacy story simple (foreground location only) and avoids false positives at crowded outdoor courts.

**Duplicate-run prevention at the DB layer.** A unique constraint on `(court_id, creator_id, starts_at)` backs the client-side `DuplicateRunError` handling.

**Account deletion with a fallback path.** The app calls the `delete-account` edge function when deployed; if unavailable, it records an `account_deletion_requests` row and signs the user out so the UX still works during rollout.

---

## Roadmap

Planned or in progress — **not** described as shipped above:

| Item | Notes |
|------|--------|
| **Public store listing** | iOS/Android build config exists (`app.json`, EAS); `APP_STORE_URL` in `constants/appLinks.ts` is still a placeholder |
| **Android distribution** | Android permissions and icons are configured; no Play Store listing yet |
| **Report moderation** | Reports are stored; no in-repo admin review UI |
| **Automated arrival verification** | Check-in is manual only; geofencing is intentionally out of scope for now |
| **Push notifications** | Not implemented |
| **Remove legacy mock data** | `data/courts.ts`, `services/courts.ts`, and `services/runs-store.ts` are unused prototypes — safe to delete in a cleanup pass |

---

## Links

| Resource | URL |
|----------|-----|
| Privacy Policy | https://rbillups.github.io/runit/privacy |
| Terms of Use | https://rbillups.github.io/runit/terms |
| Support | https://rbillups.github.io/runit/support |

---

## License

Private project. All rights reserved.
