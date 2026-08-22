import {
  GoogleAuthProvider,
  type User as FirebaseUser,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { type Firestore, setDoc } from 'firebase/firestore';

import { type Clock, systemClock } from '@/domain/clock';
import type { User } from '@/domain/types';

import { SignInCancelledError, type AuthService } from '../repositories';
import { getFirebaseAuth } from './app';
import { userDoc } from './paths';

// Google's own error codes for "the person closed the window", which is a normal
// outcome rather than a failure worth showing.
const CANCELLED = new Set([
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/user-cancelled',
]);

/**
 * The Firebase-backed account layer. The difference that matters versus
 * GoogleAuthService: this produces a real Firebase session, so `request.auth.uid`
 * exists and the Firestore security rules can actually enforce who reads what.
 * A client-side-only OAuth identity cannot do that.
 */
export class FirebaseAuthService implements AuthService {
  constructor(
    private readonly db: Firestore,
    private readonly clock: Clock = systemClock
  ) {}

  isGoogleConfigured(): boolean {
    return true; // Firebase Auth carries its own Google provider config.
  }

  /** Waits for Firebase to rehydrate persisted auth before answering. */
  async restore(): Promise<User | null> {
    const auth = getFirebaseAuth();
    const current = await new Promise<FirebaseUser | null>((resolve) => {
      const unsub = onAuthStateChanged(auth, (user) => {
        unsub();
        resolve(user);
      });
    });
    return current ? this.toUser(current) : null;
  }

  async signInWithGoogle(): Promise<User> {
    try {
      const credential = await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider());
      return await this.record(credential.user);
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      if (CANCELLED.has(code)) throw new SignInCancelledError();
      throw err;
    }
  }

  /**
   * An anonymous Firebase account. Still a real uid, so an anonymous user can
   * pair and sync exactly like a Google one — it simply cannot be recovered on
   * another device.
   */
  async continueAsGuest(): Promise<User> {
    const credential = await signInAnonymously(getFirebaseAuth());
    return this.record(credential.user);
  }

  async signOut(): Promise<void> {
    await firebaseSignOut(getFirebaseAuth());
  }

  private toUser(fbUser: FirebaseUser): User {
    const now = this.clock.now();
    const createdAt = Number(fbUser.metadata.creationTime ? Date.parse(fbUser.metadata.creationTime) : now);
    return {
      id: fbUser.uid,
      provider: fbUser.isAnonymous ? 'guest' : 'google',
      email: fbUser.email,
      name: fbUser.displayName?.trim() || (fbUser.isAnonymous ? 'Guest' : 'Friend'),
      photoUrl: fbUser.photoURL,
      createdAt: Number.isNaN(createdAt) ? now : createdAt,
      lastSignInAt: now,
    };
  }

  /**
   * The user document is what the couple listener watches and what the security
   * rules read, so it has to exist before anything else can work. `merge` keeps
   * an existing coupleId intact across re-authentication.
   */
  private async record(fbUser: FirebaseUser): Promise<User> {
    const user = this.toUser(fbUser);
    await setDoc(
      userDoc(this.db, user.id),
      { displayName: user.name, photoUrl: user.photoUrl, lastSignInAt: user.lastSignInAt },
      { merge: true }
    );
    return user;
  }
}
