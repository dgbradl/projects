import { describe, expect, it } from 'vitest';

import {
  answerParts,
  canAnswer,
  canReveal,
  msUntilReveal,
  isPair,
  questionParts,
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

// A pair is one exchange carrying two prompts, answered in a single sealed
// pass. It must stay invisible to the status machine — that is the property
// that lets it inherit reveal policies, presence and passing for free.
describe('pair cards', () => {
  function makePair(): Exchange {
    const e = makeExchange();
    return {
      ...e,
      question: { ...e.question, text: 'Your guess?', parts: ['Your guess?', 'The truth?'] },
    };
  }

  const answerPair = (e: Exchange, who: string) =>
    withAnswer(e, {
      authorId: who,
      text: `${who} guess`,
      texts: [`${who} guess`, `${who} truth`],
      answeredAt: T0 + 1000,
    });

  it('reads both prompts, and one prompt for an ordinary question', () => {
    expect(questionParts(makePair())).toEqual(['Your guess?', 'The truth?']);
    expect(questionParts(makeExchange())).toEqual(['Test?']);
    expect(isPair(makePair())).toBe(true);
    expect(isPair(makeExchange())).toBe(false);
  });

  it('is still one answer per person, so the status machine is unchanged', () => {
    const half = answerPair(makePair(), ME);
    expect(statusOf(half, T0 + 2000)).toBe('one_answered');
    expect(canAnswer(half, ME)).toBe(false);

    const both = answerPair(half, PARTNER);
    expect(statusOf(both, T0 + 2000)).toBe('revealable');
  });

  it('keeps each part addressable, and falls back to text when single-part', () => {
    const both = answerPair(answerPair(makePair(), ME), PARTNER);
    expect(answerParts(both.answers[ME])).toEqual(['me guess', 'me truth']);
    expect(answerParts(both.answers[PARTNER])[1]).toBe('partner truth');

    const single = answered(makeExchange(), ME);
    expect(answerParts(single.answers[ME])).toEqual(['me says']);
  });

  it('can be passed on as a whole card', () => {
    const passed = withAnswer(makePair(), {
      authorId: ME,
      text: '',
      texts: null,
      answeredAt: T0 + 1000,
      passed: true,
    });
    expect(statusOf(passed, T0 + 2000)).toBe('one_answered');
    expect(answerParts(passed.answers[ME])).toEqual(['']);
  });
});
