import { describe, expect, it } from 'vitest';

import { pairSequences, seedPacks } from '@/data/seed';
import { cardsIn, findCard, toCards } from '@/domain/cards';
import type { PairSequence, QuestionPack } from '@/domain/types';

const cards = toCards(seedPacks, pairSequences);

function pack(id: string, texts: string[]): QuestionPack {
  return {
    id,
    title: id,
    categoryId: 'silly',
    description: '',
    price: null,
    version: 1,
    questions: texts.map((text, i) => ({
      id: `${id}-q${i + 1}`,
      packId: id,
      categoryId: 'silly' as const,
      text,
      intensity: 1 as const,
    })),
  };
}

const pairOf = (packId: string, prediction: string, reality: string): PairSequence => ({
  id: 'PX',
  packId,
  perception: 'testing',
  predictionQuestionId: prediction,
  realityQuestionId: reality,
});

describe('toCards', () => {
  it('deals every question once, with each pair folded into a single card', () => {
    const questionCount = seedPacks.reduce((n, p) => n + p.questions.length, 0);
    expect(cards).toHaveLength(questionCount - pairSequences.length);
    expect(cards.filter((c) => c.pairId !== null)).toHaveLength(pairSequences.length);
  });

  it('carries both prompts on a pair card, prediction first', () => {
    for (const pair of pairSequences) {
      const card = findCard(cards, pair.predictionQuestionId);
      expect(card, pair.id).toBeDefined();
      expect(card!.parts).toHaveLength(2);
      expect(card!.pairId).toBe(pair.id);
      expect(card!.perception).toBe(pair.perception);
    }
  });

  // The whole point of the selector: drawing a reality half on its own would
  // ask someone to answer the back half of a question they never saw the front
  // of, and would make the prediction unanswerable.
  it('never deals a reality half as its own card', () => {
    const realityIds = new Set(pairSequences.map((p) => p.realityQuestionId));
    expect(cards.some((c) => realityIds.has(c.id))).toBe(false);
  });

  it('gives a pair the intensity of its heavier half', () => {
    const packs = [pack('p', ['guess', 'truth'])];
    packs[0].questions[1].intensity = 3;
    const [card] = toCards(packs, [pairOf('p', 'p-q1', 'p-q2')]);
    expect(card.intensity).toBe(3);
  });

  // Retiring one half must not silently swallow the other.
  it('leaves both questions in the deck when a pair no longer forms', () => {
    const packs = [pack('p', ['guess', 'truth'])];
    const orphaned = toCards(packs, [pairOf('p', 'p-q-gone', 'p-q2')]);
    expect(orphaned.map((c) => c.id)).toEqual(['p-q1', 'p-q2']);
    expect(orphaned.every((c) => c.pairId === null)).toBe(true);
  });

  it('keeps deck order and category', () => {
    for (const cat of ['silly', 'intimate'] as const) {
      const deck = cardsIn(cards, cat);
      expect(deck.length).toBeGreaterThan(0);
      expect(deck.every((c) => c.categoryId === cat)).toBe(true);
      const intensities = deck.map((c) => c.intensity);
      expect(intensities).toEqual([...intensities].sort());
    }
  });
});
