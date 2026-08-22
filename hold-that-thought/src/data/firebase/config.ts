// Firebase project config. Like the Google OAuth client IDs in
// `src/auth/googleConfig.ts`, these are PUBLIC identifiers — a Firebase web
// config is designed to ship inside the client bundle, and security comes from
// Firestore rules, not from hiding these values. They differ per environment,
// so they live in `.env.local`. See `.env.example`.
//
// When they are absent the app falls back to the local AsyncStorage + mock
// partner stack, which is what `npm run web` and the Playwright suite use.

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

/** Placeholder values from `.env.example` must not count as configured. */
function clean(value: string | undefined): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed || trimmed.startsWith('your-') || trimmed.includes('REPLACE_ME')) return '';
  return trimmed;
}

const raw = {
  apiKey: clean(process.env.EXPO_PUBLIC_FIREBASE_API_KEY),
  authDomain: clean(process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN),
  projectId: clean(process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID),
  appId: clean(process.env.EXPO_PUBLIC_FIREBASE_APP_ID),
  storageBucket: clean(process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: clean(process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID),
};

/** Everything Auth + Firestore need. Storage/messaging are not used yet. */
const REQUIRED = ['apiKey', 'authDomain', 'projectId', 'appId'] as const;

export function firebaseConfig(): FirebaseConfig | null {
  if (REQUIRED.some((key) => !raw[key])) return null;
  return {
    apiKey: raw.apiKey,
    authDomain: raw.authDomain,
    projectId: raw.projectId,
    appId: raw.appId,
    ...(raw.storageBucket ? { storageBucket: raw.storageBucket } : {}),
    ...(raw.messagingSenderId ? { messagingSenderId: raw.messagingSenderId } : {}),
  };
}

export function isFirebaseConfigured(): boolean {
  return firebaseConfig() !== null;
}

/** Which required keys are missing — used to make the setup error actionable. */
export function missingFirebaseKeys(): string[] {
  return REQUIRED.filter((key) => !raw[key]).map((key) => `EXPO_PUBLIC_FIREBASE_${
    key.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()
  }`);
}
