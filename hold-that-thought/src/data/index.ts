import { isGoogleAuthConfigured } from '@/auth/googleConfig';

import { GoogleAuthService } from './auth/GoogleAuthService';
import { FirebaseAuthService } from './firebase/FirebaseAuthService';
import { FirebaseCoupleRepository } from './firebase/FirebaseCoupleRepository';
import { FirebaseExchangeRepository } from './firebase/FirebaseExchangeRepository';
import { FirebasePartnerService } from './firebase/FirebasePartnerService';
import {
  UnpairedExchangeRepository,
  UnpairedPartnerService,
} from './firebase/UnpairedExchangeRepository';
import { getDb } from './firebase/app';
import { isFirebaseConfigured } from './firebase/config';
import { LocalExchangeRepository } from './local/LocalExchangeRepository';
import { LocalPackRepository } from './local/LocalPackRepository';
import { MockPartnerService } from './local/MockPartnerService';
import { asyncStorageKV } from './local/asyncStorageKV';
import type { KeyValueStore } from './local/storage';
import type {
  AuthService,
  CoupleRepository,
  ExchangeRepository,
  PackRepository,
  PartnerService,
} from './repositories';

export type RepositoryMode = 'local' | 'firebase';

export interface Repositories {
  exchanges: ExchangeRepository;
  packs: PackRepository;
  partner: PartnerService;
  auth: AuthService;
  /** null in local mode: there is no one to pair with on a single device. */
  couples: CoupleRepository | null;
  mode: RepositoryMode;
}

/**
 * Which stack the app runs on is decided by configuration, never by a flag
 * someone has to remember to flip. With no EXPO_PUBLIC_FIREBASE_* values the app
 * behaves exactly as it always has — single device, simulated partner — which is
 * also what the Playwright suite depends on.
 */
export function shouldUseFirebase(): boolean {
  // The Playwright suite drives the local AsyncStorage + mock-partner stack:
  // there is no simulated partner on the Firestore path, so every flow test
  // needs this one regardless of what credentials the developer has configured.
  // Set by playwright.config.ts; nothing else should ever set it.
  if (process.env.EXPO_PUBLIC_FORCE_LOCAL_STACK === '1') return false;
  return isFirebaseConfigured();
}

export function createLocalRepositories(
  kv: KeyValueStore = asyncStorageKV,
  isImpatient: () => boolean = () => false
): Repositories & { partner: MockPartnerService } {
  const exchanges = new LocalExchangeRepository(kv);
  const partner = new MockPartnerService(kv, exchanges, isImpatient);
  const auth = new GoogleAuthService(kv, { isConfigured: isGoogleAuthConfigured });
  return { exchanges, packs: new LocalPackRepository(), partner, auth, couples: null, mode: 'local' };
}

/**
 * Signed in but not yet paired. Auth and pairing are live; the shared history
 * does not exist until a couple does, so exchanges stay empty until
 * `bindCouple()` supplies one.
 */
export function createFirebaseRepositories(): Repositories {
  const db = getDb();
  return {
    exchanges: new UnpairedExchangeRepository(),
    packs: new LocalPackRepository(), // decks ship in the bundle; nothing to sync
    partner: new UnpairedPartnerService(),
    auth: new FirebaseAuthService(db),
    couples: new FirebaseCoupleRepository(db),
    mode: 'firebase',
  };
}

/** Swap in the real exchange stack once we know who the couple is. */
export function bindCouple(
  base: Repositories,
  coupleId: string,
  myId: string,
  partnerId: () => string | null
): Repositories {
  const db = getDb();
  return {
    ...base,
    exchanges: new FirebaseExchangeRepository(db, coupleId, myId),
    partner: new FirebasePartnerService(db, coupleId, myId, partnerId),
  };
}
