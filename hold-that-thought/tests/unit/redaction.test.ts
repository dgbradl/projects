import { describe, expect, it } from 'vitest';

import {
  isAnswerReadable,
  isRevealed,
  redactedAnswer,
} from '@/data/firebase/FirebaseExchangeRepository';
import { statusOf } from '@/domain/exchangeMachine';
import type { Exchange } from '@/domain/types';

const ME = 'uid-me';
const THEM = 'uid-them';

function exchangeWith(answers: Exchange['answers'], revealedAt: number | null = null): Exchange {
  return {
    id: 'x1',
    coupleId: 'c1',
    askerId: ME,
    responderId: THEM,
    question: { questionId: 'q1', categoryId: 'relationship', text: 'Why me?', isCustom: false },
    revealPolicy: { mode: 'instant' },
    status: 'asked',
    answers,
    answeredBy: Object.keys(answers),
    createdAt: 0,
    revealedAt,
  };
}

describe('answer redaction', () => {
  it('always lets you read your own answer', () => {
    expect(isAnswerReadable(ME, ME, false)).toBe(true);
    expect(isAnswerReadable(ME, ME, true)).toBe(true);
  });

  it("withholds the partner's answer until the reveal", () => {
    expect(isAnswerReadable(THEM, ME, false)).toBe(false);
    expect(isAnswerReadable(THEM, ME, true)).toBe(true);
  });

  it('treats a missing revealedAt as sealed', () => {
    expect(isRevealed(null)).toBe(false);
    expect(isRevealed(undefined)).toBe(false);
    expect(isRevealed(0)).toBe(true); // an epoch reveal is still a reveal
    expect(isRevealed(1_700_000_000)).toBe(true);
  });

  it('carries no text in a redacted placeholder', () => {
    const placeholder = redactedAnswer(THEM);
    expect(placeholder.text).toBe('');
    expect(placeholder.redacted).toBe(true);
    expect(placeholder.authorId).toBe(THEM);
  });

  // The reason redaction can work at all: the domain counts answers, it never
  // reads them. A sealed partner answer still moves the exchange forward.
  it('still counts a redacted answer, so the status machine is unaffected', () => {
    const mine = { authorId: ME, text: 'Because you laugh at my jokes.', answeredAt: 1 };
    const sealed = redactedAnswer(THEM);

    expect(statusOf(exchangeWith({ [ME]: mine }), 10)).toBe('one_answered');
    // Both have answered; we cannot read theirs, but the reveal is still due.
    expect(statusOf(exchangeWith({ [ME]: mine, [THEM]: sealed }), 10)).toBe('revealable');
  });

  it('does not leak text through the placeholder when both have answered', () => {
    const mine = { authorId: ME, text: 'mine', answeredAt: 1 };
    const exchange = exchangeWith({ [ME]: mine, [THEM]: redactedAnswer(THEM) });
    expect(exchange.answers[THEM].text).toBe('');
    expect(exchange.answers[THEM].redacted).toBe(true);
  });

  // Passing is sealed for the same reason the text is: learning that your
  // partner declined while you are still writing would change what you write.
  it('does not reveal that the partner passed before the reveal', () => {
    const placeholder = redactedAnswer(THEM);
    expect(placeholder.passed).toBeUndefined();

    const mine = { authorId: ME, text: 'mine', answeredAt: 1 };
    const exchange = exchangeWith({ [ME]: mine, [THEM]: placeholder });
    // All the partner's card says is that they answered — which a pass is.
    expect(exchange.answers[THEM].passed).toBeUndefined();
    expect(exchange.answers[THEM].redacted).toBe(true);
    expect(statusOf(exchange, 10)).toBe('revealable');
  });
});
