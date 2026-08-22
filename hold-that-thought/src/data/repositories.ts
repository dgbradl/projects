import type { Answer, Category, Exchange, QuestionPack, User } from '@/domain/types';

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
export interface PartnerService {
  start(): void;
  stop(): void;
  onExchangeCreated(exchange: Exchange): Promise<void>;
  requestPresence(exchangeId: string): void;
  releasePresence(exchangeId: string): void;
  subscribePresence(exchangeId: string, cb: (present: boolean) => void): () => void;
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

/** Thrown when the user closes the Google consent screen without finishing. */
export class SignInCancelledError extends Error {
  constructor() {
    super('Sign-in was cancelled.');
    this.name = 'SignInCancelledError';
  }
}
