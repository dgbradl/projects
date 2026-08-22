# Hold That Thought

A couples app: one of you poses a question, **both** of you answer, and neither
answer is shown until the reveal — instantly, at a scheduled time, or only when
you open it **together**.

This is the **playable prototype** milestone: the full app experience runs on
one device with a simulated partner ("Alex") who answers on their own schedule
and even survives app restarts. Data lives locally (AsyncStorage). Accounts,
real partner sync (Firebase), push notifications, and purchasable question
packs come in later milestones — the data layer is already shaped for them
(see `src/data/repositories.ts`).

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
src/domain/       pure TS: types + the exchange state machine (unit-tested)
src/data/         repository interfaces, local impls, mock partner, seed decks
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
