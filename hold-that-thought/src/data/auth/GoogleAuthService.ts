import type { GoogleIdTokenClaims } from '@/auth/idToken';
import { guestUser, userFromClaims } from '@/auth/user';
import type { Clock } from '@/domain/clock';
import { systemClock } from '@/domain/clock';
import type { User } from '@/domain/types';

import type { AuthService } from '../repositories';
import type { KeyValueStore } from '../local/storage';
import { SessionStore } from './SessionStore';

/** The OAuth round-trip, injected so the service is testable without a browser. */
export type GooglePrompt = () => Promise<GoogleIdTokenClaims>;

export interface GoogleAuthServiceOptions {
  /** Whether an OAuth client ID exists for this platform. Injected rather than
   *  imported so this module stays free of react-native and runs under vitest. */
  isConfigured: () => boolean;
  prompt?: GooglePrompt;
  clock?: Clock;
}

export class GoogleAuthService implements AuthService {
  private readonly sessions: SessionStore;
  private readonly clock: Clock;
  private readonly configured: () => boolean;
  private prompt: GooglePrompt | null;
  // Loaded lazily: importing the flow pulls in expo-web-browser, which we do
  // not want to touch on launch (or at all, in unit tests).
  private loadPrompt: (() => Promise<GooglePrompt>) | null;

  constructor(kv: KeyValueStore, options: GoogleAuthServiceOptions) {
    this.sessions = new SessionStore(kv);
    this.clock = options.clock ?? systemClock;
    this.configured = options.isConfigured;
    this.prompt = options.prompt ?? null;
    this.loadPrompt = options.prompt
      ? null
      : () => import('./googleSignIn').then((m) => m.promptGoogleSignIn);
  }

  isGoogleConfigured(): boolean {
    return this.configured();
  }

  async restore(): Promise<User | null> {
    const session = await this.sessions.read();
    return session?.user ?? null;
  }

  async signInWithGoogle(): Promise<User> {
    if (!this.configured()) {
      throw new Error('Google sign-in is not configured. Add OAuth client IDs — see .env.example.');
    }
    if (!this.prompt) {
      this.prompt = await this.loadPrompt!();
    }
    const claims = await this.prompt();
    const now = this.clock.now();
    const previous = await this.sessions.read();
    const user = userFromClaims(claims, now, previous?.user ?? null);
    await this.sessions.write(user, now);
    return user;
  }

  async continueAsGuest(): Promise<User> {
    const now = this.clock.now();
    const previous = await this.sessions.read();
    const user = guestUser(now, previous?.user ?? null);
    await this.sessions.write(user, now);
    return user;
  }

  /**
   * Clears the session only. Exchanges stay on the device — this is a local
   * prototype, and silently destroying the couple's history on sign-out would
   * be a nasty surprise. "Erase all data" in Settings is the explicit path.
   */
  async signOut(): Promise<void> {
    await this.sessions.clear();
  }
}
