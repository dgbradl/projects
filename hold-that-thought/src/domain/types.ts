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
  // Both halves of a pair card, in part order. A pair is answered in one sealed
  // pass, so it is one Answer with two texts rather than two answers — which is
  // what keeps the whole existing state machine, reveal policy and pass
  // behaviour intact. `text` mirrors texts[0] for anything that renders a
  // single answer. Read it through answerParts(); null when single-part.
  texts?: string[] | null;
}

export interface Exchange {
  id: string;
  coupleId: string; // 'local-couple' until real accounts exist
  askerId: string;
  responderId: string;
  question: {
    // null = custom question. For a pair, the id of its prediction half — the
    // card is asked by that id, and both prompts are snapshotted in `parts`.
    questionId: string | null;
    categoryId: CategoryId;
    text: string;
    isCustom: boolean;
    // A pair card: two prompts — a prediction about your partner, then your own
    // reality — answered and sealed together, revealed side by side. `text`
    // mirrors parts[0]. Read it through questionParts(); null when single-part.
    parts?: string[] | null;
    // 'G1'…'G5' when this is a grenade. Snapshotted rather than looked up
    // because the SECURITY RULES read it: it is what tells the server that this
    // exchange may not be revealed until both members have agreed to open it.
    grenadeId?: string | null;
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

// A two-card perception-versus-reality sequence. Both prompts are answered and
// locked before either is shown, so neither person can adjust after hearing the
// other. The reveal puts each prediction beside the answer it tried to predict
// — never scored, never framed as who-knows-whom-better.
export interface PairSequence {
  id: string;
  packId: string;
  /** What the prediction is testing, for the reveal header. */
  perception: string;
  /** Answered and sealed first: what you think your partner's answer will be. */
  predictionQuestionId: string;
  /** Answered and sealed second: your own answer. */
  realityQuestionId: string;
}

// A card whose answer can change how a couple understands an important part of
// the relationship. Not "extra deep" and not a trap: what separates a grenade
// is that it is framed before it opens and held afterwards, and that it is
// never dealt without the couple having asked for it.
export interface Grenade {
  id: string;
  questionId: string;
  /** Short label for the card, e.g. "The fight you have never had". */
  title: string;
  /** Said before every grenade, whichever card it is. */
  frame: string;
  /** This card's own warning, shown with the frame. */
  beforeReveal: string;
  /** After the reveal, the listener speaks first — in this order. */
  listenerScript: string[];
  /** This card's own guidance, shown with the script. */
  afterReveal: string;
  /** How to stop without it becoming an escape hatch. */
  pause: string;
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
