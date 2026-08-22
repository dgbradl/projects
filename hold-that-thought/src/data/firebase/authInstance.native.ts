import AsyncStorage from '@react-native-async-storage/async-storage';
import { type FirebaseApp } from 'firebase/app';
import { type Auth, type Persistence, initializeAuth } from 'firebase/auth';
import * as firebaseAuth from 'firebase/auth';

// React Native has no IndexedDB or localStorage, so Firebase Auth needs to be
// told where to keep the session. Without this the user is signed out on every
// cold start.
//
// `getReactNativePersistence` only exists in Firebase's react-native build, which
// Metro selects and TypeScript does not — the published types describe the
// browser build. Rather than suppress the whole import, narrow the module to the
// one member we need so the call itself stays typed.
const getReactNativePersistence = (
  firebaseAuth as unknown as {
    getReactNativePersistence(storage: typeof AsyncStorage): Persistence;
  }
).getReactNativePersistence;

export function createAuth(app: FirebaseApp): Auth {
  return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
}
