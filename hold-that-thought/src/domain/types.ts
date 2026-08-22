// Core data model. Rules that keep this Firestore-mirrorable later:
// string IDs, epoch-ms timestamps, `null` over `undefined`,
// answers keyed by authorId so security rules can gate reads per user.

export type CategoryId =
  | 'mundane'
  | 'silly'
  | 'relationship'
  | 'spicy'
  | 'intimate'
  | 'conflict'
  | 'enhancing';

export interface Category {
  id: CategoryId;
  label: string;
  tagline: string;
  colorToken: string; // key into theme color tokens
  sortOrder: number;
}

export interface Question {
  id: string;
  packId: string;
  categoryId: CategoryId;
  text: string;
  intensity: 1 | 2 | 3;
}

export interface QuestionPack {
  id: string;
  title: string;
  categoryId: CategoryId;
  description: string;
  questions: Question[];
  // null = free/built-in. Paid entitlements will live on the future user doc
  // (entitledPackIds), never on the pack itself.
  price: null | { productId: string };
  version: number;
}

export type RevealPolicy =
  | { mode: 'instant' }
  | { mode: 'scheduled'; revealAt: number }
  | { mode: 'simultaneous' };

export type ExchangeStatus =
  | 'draft'
  | 'asked'
  | 'one_answered'
  | 'locked'
  | 'revealable'
  | 'revealed';

export interface Answer {
  authorId: string; // 'me' | 'partner' locally; a Firebase uid once paired
  text: string;
  answeredAt: number;
  // True when we know this author has answered but are not allowed to read the
  // text yet — the reveal has not fired, and the security rules withhold it.
  // `text` is '' in that case. The domain only ever counts answers, so every
  // status calculation still works; no screen renders text before 'revealed'.
  redacted?: boolean;
  // A declined answer. Passing is a complete answer, not an absence: it counts
  // toward the reveal like any other, so the exchange still moves and nobody is
  // left waiting on a question they do not want to answer. `text` is ''.
  // It rides on the answer document, so like the text it stays sealed until the
  // reveal — your partner never learns you passed while they are still writing.
  passed?: boolean;
}

export interface Exchange {
  id: string;
  coupleId: string; // 'local-couple' until real accounts exist
  askerId: string;
  responderId: string;
  question: {
    questionId: string | null; // null = custom question
    categoryId: CategoryId;
    text: string;
    isCustom: boolean;
  };
  revealPolicy: RevealPolicy;
  // Persisted as a query cache; the truth is always statusOf() in exchangeMachine.
  status: ExchangeStatus;
  answers: Record<string, Answer>;
  // Who has answered, independent of whose text we can read. Locally this is
  // just Object.keys(answers); when synced it is the field that lets a partner
  // see "they've answered" without seeing what they said.
  answeredBy?: string[];
  createdAt: number;
  revealedAt: number | null;
}

export type TimelineKind = 'awaiting_you' | 'awaiting_partner' | 'locked' | 'ready' | 'revealed';

export interface TimelineEntry {
  exchange: Exchange;
  kind: TimelineKind;
}

export const ME = 'me';
export const PARTNER = 'partner';
export const LOCAL_COUPLE = 'local-couple';

// ── Accounts ────────────────────────────────────────────────────────────────
// A signed-in identity. `id` is the provider's stable subject (Google's `sub`
// claim), so it survives email changes and is what the future Firebase
// milestone will key `users/{id}` on. 'guest' accounts are device-local and
// exist so the prototype stays playable before OAuth credentials are wired up.

export type AuthProvider = 'google' | 'guest';

export interface User {
  id: string;
  provider: AuthProvider;
  email: string | null;
  name: string;
  photoUrl: string | null;
  createdAt: number;
  lastSignInAt: number;
}

// What we persist between launches. Deliberately NOT the raw id_token: there is
// no server to present it to, so keeping it at rest would be secret material
// with no consumer. Re-authenticating mints a fresh one.
export interface StoredSession {
  user: User;
  signedInAt: number;
}

export type AuthStatus = 'restoring' | 'signed_out' | 'signing_in' | 'signed_in';

// ── Couples ─────────────────────────────────────────────────────────────────
// Two accounts linked by an invite code. Every exchange lives under a couple,
// and the security rules key off `memberIds`.

export interface Couple {
  id: string;
  memberIds: string[];
  createdAt: number;
}

export interface Invite {
  code: string;
  coupleId: string;
  createdAt: number;
  expiresAt: number;
}

/** Thrown when an invite code is unknown, expired, or already redeemed. */
export class InviteInvalidError extends Error {
  constructor(message = 'That code did not work. Ask for a fresh one.') {
    super(message);
    this.name = 'InviteInvalidError';
  }
}
