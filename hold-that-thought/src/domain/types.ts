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
  authorId: string; // 'me' | 'partner' for now; Firebase uid later
  text: string;
  answeredAt: number;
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
