import { type FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { type Auth } from 'firebase/auth';
import { type Firestore, getFirestore } from 'firebase/firestore';

import { createAuth } from './authInstance';
import { firebaseConfig, missingFirebaseKeys } from './config';

// Lazy singletons. Nothing here runs at import time: the local (mock) stack must
// stay usable — and the Playwright suite must stay green — with no Firebase
// config present at all.

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (app) return app;
  const config = firebaseConfig();
  if (!config) {
    throw new Error(
      `Firebase is not configured. Missing: ${missingFirebaseKeys().join(', ')}. ` +
        'Copy .env.example to .env.local and fill it in, then restart expo start.'
    );
  }
  // Reuse an app if one already exists (fast refresh re-runs module bodies).
  app = getApps()[0] ?? initializeApp(config);
  return app;
}

export function getFirebaseAuth(): Auth {
  authInstance ??= createAuth(getFirebaseApp());
  return authInstance;
}

export function getDb(): Firestore {
  dbInstance ??= getFirestore(getFirebaseApp());
  return dbInstance;
}
