import type { Answer, Category, Couple, Exchange, Invite, QuestionPack, User } from '@/domain/types';

// THE BACKEND BOUNDARY.
// Screens and the store only ever touch these interfaces. Today they are backed
// by AsyncStorage + a mock partner; the Firebase milestone swaps in
// implementations backed by Auth/Firestore/FCM without touching any UI code.
// `subscribe` is deliberately shaped like Firestore's onSnapshot: push-based,
// returns an unsubscribe function.

export interface ExchangeRepository {
  list(): Promise<Exchange[]>;
  get(id: string): Promise<Exchange | null>;
  create(exchange: Exchange): Promise<void>;
  submitAnswer(exchangeId: string, answer: Answer): Promise<Exchange>;
  markRevealed(exchangeId: string, at: number): Promise<Exchange>;
  clearAll(): Promise<void>;
  subscribe(cb: (all: Exchange[]) => void): () => void;
}

export interface PackRepository {
  listPacks(): Promise<QuestionPack[]>;
  listCategories(): Promise<Category[]>;
}

// Simulates the other half of the couple. In the Firebase milestone this
// interface disappears: the real partner answers via their own device, and
// presence comes from a realtime channel.
/** Who has agreed to open a grenade. Both must, before it can be revealed. */
export interface ConsentState {
  mine: boolean;
  theirs: boolean;
}

export interface PartnerService {
  start(): void;
  stop(): void;
  onExchangeCreated(exchange: Exchange): Promise<void>;
  requestPresence(exchangeId: string): void;
  releasePresence(exchangeId: string): void;
  subscribePresence(exchangeId: string, cb: (present: boolean) => void): () => void;

  /**
   * Agree, on this device, to open a grenade. Durable and one-way: unlike
   * presence, which means "I am holding the button right now", consent survives
   * putting the phone down. The security rules require both members to have
   * agreed before the reveal is allowed, so this is a gate and not a courtesy.
   */
  recordConsent(exchangeId: string): Promise<void>;
  subscribeConsent(exchangeId: string, cb: (state: ConsentState) => void): () => void;

  // Simulation-only affordances. A real partner answers on their own device and
  // Firestore pushes the result, so there is nothing to commit on foreground and
  // no "they are typing" signal to report. Callers must treat these as optional.

  /** Commit any simulated answers that fell due while the app was backgrounded. */
  materialize?(): Promise<void>;
  /** How far along the simulated partner is, for the waiting screen. */
  partnerStage?(exchangeId: string): Promise<'unseen' | 'thinking' | 'done'>;
}

// Accounts. Today: Google OAuth straight from the client, session cached in
// AsyncStorage. The Firebase milestone replaces the implementation with
// signInWithCredential + a users/{uid} doc; this interface and every screen
// above it stay exactly as they are.
export interface AuthService {
  /** Rehydrate a previous session on launch. Resolves null when signed out. */
  restore(): Promise<User | null>;
  signInWithGoogle(): Promise<User>;
  /** Device-local account, used before OAuth credentials are configured. */
  continueAsGuest(): Promise<User>;
  signOut(): Promise<void>;
  /** False when no OAuth client ID is present for this platform. */
  isGoogleConfigured(): boolean;
}

// Pairing. Two accounts become a couple when one creates an invite code and the
// other redeems it. Everything below the couple — exchanges, answers, presence —
// is readable only by its members, enforced by security rules rather than by the
// client being polite.
export interface CoupleRepository {
  /** The couple this user belongs to, or null while unpaired. Push-based. */
  subscribe(userId: string, cb: (couple: Couple | null) => void): () => void;
  /** Mint a fresh single-use code for a partner to redeem. */
  createInvite(userId: string): Promise<Invite>;
  /** Join the couple behind `code`. Throws InviteInvalidError if it will not do. */
  redeemInvite(userId: string, code: string): Promise<Couple>;
}

/** Thrown when the user closes the Google consent screen without finishing. */
export class SignInCancelledError extends Error {
  constructor() {
    super('Sign-in was cancelled.');
    this.name = 'SignInCancelledError';
  }
}
