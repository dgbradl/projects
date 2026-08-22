import { type FirebaseApp } from 'firebase/app';
import { type Auth, getAuth } from 'firebase/auth';

// Web (and Node, for tests): the default persistence is IndexedDB/localStorage,
// which is what we want in a browser. React Native has no such storage, so
// `authInstance.native.ts` overrides this module with an AsyncStorage-backed
// persistence. Metro picks the .native variant automatically on iOS/Android.
export function createAuth(app: FirebaseApp): Auth {
  return getAuth(app);
}
