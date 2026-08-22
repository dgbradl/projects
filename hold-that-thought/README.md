# Hold That Thought

A couples app: one of you poses a question, **both** of you answer, and neither
answer is shown until the reveal — instantly, at a scheduled time, or only when
you open it **together**.

This is the **playable prototype** milestone: the full app experience runs on
one device with a simulated partner ("Alex") who answers on their own schedule
and even survives app restarts, with data local to the device (AsyncStorage).

Configure Firebase and it becomes the real thing: two accounts, paired by an
invite code, syncing live — see **[Using it with your partner](#using-it-with-your-partner)**.
Push notifications and purchasable question packs come in later milestones; the
data layer is already shaped for them (see `src/data/repositories.ts`).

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

## Using it with your partner

With Firebase configured the app stops simulating a partner and syncs with a
real one. Two people, two devices, one shared history.

1. **Create a Firebase project.** Enable **Authentication** (Google, and
   Anonymous if you want a no-account way in) and **Cloud Firestore**. The free
   Spark plan covers all of this — no billing card, because nothing here uses
   Cloud Functions.
2. `cp .env.example .env.local` and fill in the `EXPO_PUBLIC_FIREBASE_*` values
   from *Project settings → General → Your apps → Web app*.
3. Point the CLI at that project, once per machine:

   ```bash
   npx firebase login
   npx firebase use --add          # pick the project; writes .firebaserc
   ```

   The CLI ships as a devDependency, so `npx firebase` works without a global
   install. `.firebaserc` is gitignored — it names *your* project, not the app's.
4. `npm run deploy:web` — exports the web build and pushes it, along with
   `firestore.rules`, to Firebase Hosting.
5. Add the deployed origin to **Auth → Settings → Authorised domains**, and to
   the Google OAuth client's authorised origins.
6. Both of you open the URL and *Add to Home Screen*. One of you shares the
   8-character code from the pairing screen; the other types it in.

Leaving the Firebase values blank is a supported configuration, not a broken
one: the app falls back to the original single-device stack with the simulated
partner, which is what `npm run web` and the Playwright suite use.

### How your answers stay secret

The promise is that neither of you sees the other's answer until the reveal. That
is enforced by the server, not by the app being well-behaved.

Answer text lives in its own document per author
(`couples/{id}/exchanges/{id}/answers/{uid}`), and `firestore.rules` will not
release your partner's until the reveal has genuinely fired. The exchange
document records only *that* someone answered, via `answeredBy`, which is what
lets the app show "waiting for them" without leaking a word of it. Revealing
early is refused unless both of you have actually answered, so you cannot peek
and then write your own.

One honest limit: for **open together** reveals the rule can only check that the
exchange has been marked revealed, since presence is ephemeral. A determined
partner could mark it early. Between the two of you that is a reasonable place to
draw the line, but it is a trust boundary rather than a cryptographic one.

### Running the rules tests

The rules are the privacy boundary, so they have tests — but they need the
Firestore emulator, which needs a Java runtime:

```bash
brew install --cask temurin      # any JDK will do
npm run emulators                # in one terminal
npm test                         # in another
```

Without the emulator those tests **skip** rather than fail, and the run reports
them as skipped so a green `npm test` is never mistaken for having proved them.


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
