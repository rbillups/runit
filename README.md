# UP Next: Pickup Basketball

**Find courts. Post runs. Pull up with a squad.**

UP Next is a pickup basketball app that helps hoopers discover nearby courts, see who is playing, post runs, RSVP, manually check in at a venue, and share runs with friends.

**Now available on the Apple App Store** for iPhone and iPad. Search for **Up Next: Pickup Basketball**, or add your listing URL to `constants/appLinks.ts` (`APP_STORE_URL`).

---

## What you can do

| Feature | Description |
|--------|-------------|
| **Find courts** | Discover basketball courts near you using GPS or a manual city search |
| **See activity** | View active and upcoming runs, going/maybe counts, and who is pulling up |
| **Post a run** | Create a run at a court so others know when you are hooping |
| **RSVP** | Tap **Going** or **Maybe** on runs you want to join |
| **Check in** | Manually tap **I'm Here** when you arrive at a venue |
| **Share** | Invite hoopers after posting a run or from any run detail screen |
| **Account** | Sign in, set a username, update location, and manage your profile |

UP Next does **not** use background location tracking or automatic geofencing. Location is used only when you choose to find courts near you.

---

## Download

- **iOS (App Store):** Search **Up Next: Pickup Basketball** on the [App Store](https://apps.apple.com), or set `APP_STORE_URL` in `constants/appLinks.ts`
- **Android:** Not yet listed on Google Play

---

## Legal & support

| Resource | Link |
|----------|------|
| Privacy Policy | https://rbillups.github.io/runit/privacy |
| Terms of Use | https://rbillups.github.io/runit/terms |
| Support | https://rbillups.github.io/runit/support |
| Email | saintkeyproducts@gmail.com |

---

## Tech stack

- **App:** [Expo](https://expo.dev) 54, React Native, [Expo Router](https://docs.expo.dev/router/introduction/)
- **Backend:** [Supabase](https://supabase.com) (auth, Postgres, realtime, edge functions)
- **Court discovery:** Google Places via Supabase Edge Functions (`discover-courts`, `place-photo`, `geocode-location`)

---

## Project structure

```
app/                 Screens (Expo Router file-based routing)
components/          Shared UI (court cards, RSVP, images, reporting)
constants/           Theme, legal URLs (appLinks.ts)
contexts/            Auth state
services/            Supabase, courts, runs, location, auth
supabase/
  functions/         Edge functions (court discovery, photos, account deletion)
  migrations/        Database schema changes
docs/                Privacy, terms, and support pages (GitHub Pages)
```

---

## Local development

### Prerequisites

- Node.js 18+
- npm
- [Expo CLI](https://docs.expo.dev/get-started/installation/) (or use `npx expo`)
- iOS Simulator (macOS) or Android emulator, or Expo Go for quick previews

### Setup

1. **Clone and install**

   ```bash
   git clone https://github.com/rbillups/runit.git
   cd runit
   npm install
   ```

2. **Environment variables**

   Create a `.env` file in the project root:

   ```env
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

   Never commit real keys. Google Places API keys belong in **Supabase Edge Function secrets only**, not in the Expo app.

3. **Start the dev server**

   ```bash
   npx expo start
   ```

   Then press `i` for iOS Simulator, `a` for Android, or scan the QR code with Expo Go.

### Useful commands

```bash
npm run ios        # Open iOS simulator
npm run android    # Open Android emulator
npm run lint       # Run ESLint
```

### Production builds (EAS)

This project uses [EAS Build](https://docs.expo.dev/build/introduction/). Config lives in `eas.json` and `app.json`.

```bash
npx eas build --platform ios --profile production
npx eas submit --platform ios
```

---

## Database & edge functions

Apply migrations from `supabase/migrations/` to your Supabase project.

Deploy edge functions when needed:

```bash
supabase functions deploy discover-courts place-photo geocode-location delete-account
```

Enable realtime on `runs` and `rsvps` in the Supabase dashboard for live RSVP updates.

---

## Safety & community

Users can report runs or attendees from the run detail screen. Account deletion is available under **Account → Delete Account**. See the [Privacy Policy](https://rbillups.github.io/runit/privacy) and [Terms of Use](https://rbillups.github.io/runit/terms) for full details.

---

## License

Private project. All rights reserved unless otherwise noted.

---

Built for hoopers who never want to pull up to an empty court again.
