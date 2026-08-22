import type { Answer, Exchange, ExchangeStatus, TimelineKind } from './types';
import { ME } from './types';

// Status is always recomputed from the data (answer count + reveal policy + clock),
// never trusted from storage. The persisted `status` field is only a query cache.
//
//   draft → asked → one_answered → locked → revealable → revealed
//
//   locked → revealable when: instant — immediately;
//   scheduled — now >= revealAt; simultaneous — both partners present.

export function statusOf(e: Exchange, now: number, bothPresent = false): ExchangeStatus {
  if (e.revealedAt !== null) return 'revealed';
  const count = Object.keys(e.answers).length;
  if (count === 0) return 'asked';
  if (count === 1) return 'one_answered';
  // both answered: locked until the reveal policy releases it
  switch (e.revealPolicy.mode) {
    case 'instant':
      return 'revealable';
    case 'scheduled':
      return now >= e.revealPolicy.revealAt ? 'revealable' : 'locked';
    case 'simultaneous':
      return bothPresent ? 'revealable' : 'locked';
  }
}

export function hasAnswered(e: Exchange, authorId: string): boolean {
  return authorId in e.answers;
}

export function canAnswer(e: Exchange, authorId: string): boolean {
  return e.revealedAt === null && !hasAnswered(e, authorId);
}

export function canReveal(e: Exchange, now: number, bothPresent = false): boolean {
  return statusOf(e, now, bothPresent) === 'revealable';
}

// Pure transition: returns a new Exchange with the answer applied. Throws on
// double answers or answers after reveal, so callers can't corrupt an exchange.
export function withAnswer(e: Exchange, answer: Answer): Exchange {
  if (!canAnswer(e, answer.authorId)) {
    throw new Error(`author ${answer.authorId} cannot answer exchange ${e.id}`);
  }
  const answers = { ...e.answers, [answer.authorId]: answer };
  const next: Exchange = { ...e, answers };
  return { ...next, status: statusOf(next, answer.answeredAt) };
}

export function withRevealed(e: Exchange, now: number, bothPresent = false): Exchange {
  if (!canReveal(e, now, bothPresent)) {
    throw new Error(`exchange ${e.id} is not revealable`);
  }
  return { ...e, revealedAt: now, status: 'revealed' };
}

// How this exchange should appear in the timeline / attention strip.
export function timelineKindOf(e: Exchange, now: number, myId = ME): TimelineKind {
  const status = statusOf(e, now);
  switch (status) {
    case 'revealed':
      return 'revealed';
    case 'revealable':
      return 'ready';
    case 'locked':
      return 'locked';
    default:
      return hasAnswered(e, myId) ? 'awaiting_partner' : 'awaiting_you';
  }
}

// For scheduled reveals: ms until reveal, or null if not applicable/past.
export function msUntilReveal(e: Exchange, now: number): number | null {
  if (e.revealPolicy.mode !== 'scheduled') return null;
  const remaining = e.revealPolicy.revealAt - now;
  return remaining > 0 ? remaining : null;
}
