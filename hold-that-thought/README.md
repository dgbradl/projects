# Hold That Thought

A couples app: one of you poses a question, **both** of you answer, and neither
answer is shown until the reveal — instantly, at a scheduled time, or only when
you open it **together**.

This is the **playable prototype** milestone: the full app experience runs on
one device with a simulated partner ("Alex") who answers on their own schedule
and even survives app restarts. Data lives locally (AsyncStorage). Sign-in with
Google creates a real account; partner sync (Firebase), push notifications, and
purchasable question packs come in later milestones — the data layer is already
shaped for them (see `src/data/repositories.ts`).

## Running it on your phone

1. Install **Expo Go** from the App Store / Play Store.
2. In this directory:

   ```bash
   npm install
   npx expo start --tunnel
   ```

   (`--tunnel` is needed when the dev server runs somewhere your phone can't
   reach directly, e.g. a cloud machine. On your home network plain
   `npx expo start` is fine.)
3. Scan the QR code with your phone (Camera app on iOS, Expo Go on Android).

Tip: turn on **Impatient mode** in Settings so Alex answers in seconds while
you're trying things out. With it off, answers take 45 seconds to 3 minutes —
and arrive even if you close the app in between.

## Accounts

The app opens on a sign-in gate. **Continue with Google** creates a real account
from your Google identity; **Continue as a guest** makes a device-local account
so the prototype stays playable before OAuth credentials exist. Either way the
session survives restarts, and signing out leaves your questions and answers on
the device (Settings → *Erase all data* is the explicit way to remove them).

Google sign-in runs entirely client-side — there is no server yet. The app asks
Google for an OpenID Connect `id_token`, checks its issuer, audience, expiry and
nonce, and stores the resulting profile in AsyncStorage. It deliberately does
**not** persist the token itself: there is nothing to present it to.

> The signature on that token is not cryptographically verified, because doing
> that safely needs a backend. When the Firebase milestone lands,
> `signInWithCredential` verifies it server-side and these checks become a local
> pre-flight. Until then, treat the account as an identity for the UI, not as an
> authorisation boundary.

### Wiring up Google sign-in

Until OAuth client IDs are configured the Google button is visibly disabled and
the guest door is the way in. To switch it on:

1. In the [Google Cloud Console](https://console.cloud.google.com/apis/credentials),
   configure the OAuth consent screen (External; scopes `openid`, `profile`,
   `email`).
2. Create one OAuth client ID **per platform** — they are not interchangeable:

   | Platform | Client type | What to register |
   | --- | --- | --- |
   | Web | Web application | Origin `http://localhost:8081`, redirect `http://localhost:8081/auth/google` |
   | iOS | iOS | Bundle ID `com.holdthatthought.app` |
   | Android | Android | Package `com.holdthatthought.app` + your signing SHA-1 |

3. `cp .env.example .env.local` and paste the IDs in. `.env*.local` is
   gitignored; the IDs are public identifiers, but they are environment-specific.
4. Restart `expo start` — `EXPO_PUBLIC_*` values are inlined at bundle time, so
   a running Metro will not pick them up.

The bundle IDs above come from `app.json` (`expo.ios.bundleIdentifier` /
`expo.android.package`) and must match what you register, because Google's
installed-app clients key their redirect off `<app-id>:/oauthredirect`.

**Native sign-in needs a development build**, not Expo Go: Expo Go's URL scheme
is `exp://`, which Google will not accept as a redirect. Web works in dev as-is.

## Development

```bash
npm run web        # run in a browser (react-native-web)
npm test           # unit tests (domain + data layers, vitest)
npm run test:e2e   # Playwright smoke test against the web build
npm run typecheck  # tsc
```

Note for cloud/container dev: Metro's file watcher may not detect edits on
some filesystems — restart `expo start` after changing code if hot reload
doesn't kick in.

## Where things live

```
src/app/          screens (expo-router file routes)
src/auth/         OAuth config + pure id_token decode/verify + account mapping
src/domain/       pure TS: types + the exchange state machine (unit-tested)
src/data/         repository interfaces, local impls, mock partner, seed decks
src/data/auth/    Google sign-in flow + session persistence
src/store/        zustand store wiring repositories to screens
src/theme/        1950s rustic-pastel design tokens + fonts
src/components/   cards, fan, flip, hold-to-reveal button, paper chrome
tests/            vitest unit tests + Playwright e2e
```

### The exchange state machine

```
draft → asked → one_answered → locked → revealable → revealed
                               (instant: immediately; scheduled: at revealAt;
                                together: both holding)
```

Status is always recomputed from data (`statusOf` in
`src/domain/exchangeMachine.ts`); the stored field is just a cache.
