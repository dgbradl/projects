import { describe, expect, it } from 'vitest';

import {
  canAnswer,
  canReveal,
  msUntilReveal,
  statusOf,
  timelineKindOf,
  withAnswer,
  withRevealed,
} from '@/domain/exchangeMachine';
import type { Exchange, RevealPolicy } from '@/domain/types';
import { LOCAL_COUPLE, ME, PARTNER } from '@/domain/types';

const T0 = 1_000_000;

function makeExchange(revealPolicy: RevealPolicy = { mode: 'instant' }): Exchange {
  return {
    id: 'ex-1',
    coupleId: LOCAL_COUPLE,
    askerId: ME,
    responderId: PARTNER,
    question: { questionId: 'q1', categoryId: 'silly', text: 'Test?', isCustom: false },
    revealPolicy,
    status: 'asked',
    answers: {},
    createdAt: T0,
    revealedAt: null,
  };
}

function answered(e: Exchange, who: string, at = T0 + 1000): Exchange {
  return withAnswer(e, { authorId: who, text: `${who} says`, answeredAt: at });
}

describe('statusOf', () => {
  it('is asked with no answers', () => {
    expect(statusOf(makeExchange(), T0)).toBe('asked');
  });

  it('is one_answered after either side answers', () => {
    expect(statusOf(answered(makeExchange(), ME), T0)).toBe('one_answered');
    expect(statusOf(answered(makeExchange(), PARTNER), T0)).toBe('one_answered');
  });

  it('instant: revealable as soon as both answered', () => {
    const e = answered(answered(makeExchange(), ME), PARTNER);
    expect(statusOf(e, T0)).toBe('revealable');
  });

  it('scheduled: locked before revealAt, revealable at/after', () => {
    const revealAt = T0 + 60_000;
    const e = answered(answered(makeExchange({ mode: 'scheduled', revealAt }), ME), PARTNER);
    expect(statusOf(e, revealAt - 1)).toBe('locked');
    expect(statusOf(e, revealAt)).toBe('revealable');
    expect(statusOf(e, revealAt + 1)).toBe('revealable');
  });

  it('simultaneous: locked until both present', () => {
    const e = answered(answered(makeExchange({ mode: 'simultaneous' }), ME), PARTNER);
    expect(statusOf(e, T0)).toBe('locked');
    expect(statusOf(e, T0, true)).toBe('revealable');
  });

  it('revealed wins over everything', () => {
    const e = { ...answered(answered(makeExchange(), ME), PARTNER), revealedAt: T0 + 5000 };
    expect(statusOf(e, T0)).toBe('revealed');
  });
});

describe('withAnswer guards', () => {
  it('rejects double answers from the same author', () => {
    const e = answered(makeExchange(), ME);
    expect(() => withAnswer(e, { authorId: ME, text: 'again', answeredAt: T0 })).toThrow();
  });

  it('rejects answers after reveal', () => {
    const e = { ...answered(answered(makeExchange(), ME), PARTNER), revealedAt: T0 };
    expect(canAnswer(e, ME)).toBe(false);
  });

  it('updates the cached status field', () => {
    const e = answered(answered(makeExchange(), ME), PARTNER);
    expect(e.status).toBe('revealable');
  });
});

describe('withRevealed guards', () => {
  it('rejects revealing before both answered', () => {
    const e = answered(makeExchange(), ME);
    expect(() => withRevealed(e, T0)).toThrow();
  });

  it('rejects revealing a scheduled exchange early', () => {
    const revealAt = T0 + 60_000;
    const e = answered(answered(makeExchange({ mode: 'scheduled', revealAt }), ME), PARTNER);
    expect(() => withRevealed(e, revealAt - 1)).toThrow();
    expect(withRevealed(e, revealAt).revealedAt).toBe(revealAt);
  });

  it('reveals a simultaneous exchange only with both present', () => {
    const e = answered(answered(makeExchange({ mode: 'simultaneous' }), ME), PARTNER);
    expect(canReveal(e, T0, false)).toBe(false);
    expect(withRevealed(e, T0, true).status).toBe('revealed');
  });
});

describe('timelineKindOf', () => {
  it('maps waiting states from my perspective', () => {
    expect(timelineKindOf(makeExchange(), T0)).toBe('awaiting_you');
    expect(timelineKindOf(answered(makeExchange(), ME), T0)).toBe('awaiting_partner');
    expect(timelineKindOf(answered(makeExchange(), PARTNER), T0)).toBe('awaiting_you');
  });

  it('maps locked/ready/revealed', () => {
    const revealAt = T0 + 60_000;
    const locked = answered(answered(makeExchange({ mode: 'scheduled', revealAt }), ME), PARTNER);
    expect(timelineKindOf(locked, T0)).toBe('locked');
    expect(timelineKindOf(locked, revealAt)).toBe('ready');
    expect(timelineKindOf({ ...locked, revealedAt: revealAt }, revealAt)).toBe('revealed');
  });
});

describe('msUntilReveal', () => {
  it('returns remaining time for scheduled, null otherwise', () => {
    const revealAt = T0 + 60_000;
    const e = makeExchange({ mode: 'scheduled', revealAt });
    expect(msUntilReveal(e, T0)).toBe(60_000);
    expect(msUntilReveal(e, revealAt + 1)).toBeNull();
    expect(msUntilReveal(makeExchange(), T0)).toBeNull();
  });
});

// "A pass is always a complete answer." The domain never reads answer text, so
// this needs no special case — but it is the property the UI relies on, so it
// is worth pinning down.
describe('passing', () => {
  const pass = (e: Exchange, who: string) =>
    withAnswer(e, { authorId: who, text: '', answeredAt: T0 + 1000, passed: true });

  it('counts toward the reveal like any other answer', () => {
    const e = pass(answered(makeExchange(), ME), PARTNER);
    expect(statusOf(e, T0 + 2000)).toBe('revealable');
  });

  it('closes out the answering step for its author', () => {
    const e = pass(makeExchange(), ME);
    expect(statusOf(e, T0 + 2000)).toBe('one_answered');
    expect(canAnswer(e, ME)).toBe(false);
    expect(canAnswer(e, PARTNER)).toBe(true);
  });

  it('still respects a sealed reveal policy', () => {
    const scheduled = makeExchange({ mode: 'scheduled', revealAt: T0 + 60_000 });
    const e = pass(answered(scheduled, ME), PARTNER);
    expect(statusOf(e, T0 + 2000)).toBe('locked');
    expect(statusOf(e, T0 + 90_000)).toBe('revealable');
  });

  it('cannot be taken back once written', () => {
    const e = pass(makeExchange(), ME);
    expect(() => withAnswer(e, { authorId: ME, text: 'actually…', answeredAt: T0 + 5000 })).toThrow();
  });
});
