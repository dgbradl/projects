import { describe, expect, it } from 'vitest';

import {
  categories,
  grenadeQuestionIds,
  grenades,
  pairSequences,
  partnerAnswerBanks,
  pickPartnerAnswer,
  seedPacks,
} from '@/data/seed';
import type { CategoryId } from '@/domain/types';

describe('seed content', () => {
  it('ships 7 categories and 7 starter packs', () => {
    expect(categories).toHaveLength(7);
    expect(seedPacks).toHaveLength(7);
  });

  it('every pack has 40 well-formed free questions in its own category', () => {
    for (const pack of seedPacks) {
      expect(pack.questions).toHaveLength(40);
      expect(pack.price).toBeNull();
      for (const q of pack.questions) {
        expect(q.packId).toBe(pack.id);
        expect(q.categoryId).toBe(pack.categoryId);
        expect(q.text.length).toBeGreaterThan(10);
        expect([1, 2, 3]).toContain(q.intensity);
      }
    }
  });

  it('every pack spans all three intensities', () => {
    for (const pack of seedPacks) {
      const levels = new Set(pack.questions.map((q) => q.intensity));
      expect([...levels].sort()).toEqual([1, 2, 3]);
    }
  });

  it('every pack is ordered lightest-first', () => {
    for (const pack of seedPacks) {
      const levels = pack.questions.map((q) => q.intensity);
      expect(levels).toEqual([...levels].sort());
    }
  });

  // Exchanges persist question.questionId, so ids must be explicit content —
  // never a function of array position. Re-ordering a deck must not renumber it.
  it('question ids are explicit and independent of position', () => {
    for (const pack of seedPacks) {
      for (const q of pack.questions) {
        expect(q.id.startsWith(`${pack.id}-`)).toBe(true);
        expect(q.id).toMatch(/-q\d+$/);
      }
      // At least one card must sit at an index that does not match its number,
      // or the ids could still be positional by accident.
      const positional = pack.questions.every((q, i) => q.id === `${pack.id}-q${i + 1}`);
      expect(positional).toBe(false);
    }
  });

  it('question text is globally unique', () => {
    const texts = seedPacks.flatMap((p) => p.questions.map((q) => q.text));
    expect(new Set(texts).size).toBe(texts.length);
  });

  it('question ids are globally unique', () => {
    const ids = seedPacks.flatMap((p) => p.questions.map((q) => q.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every category has a pack and an answer bank', () => {
    for (const cat of categories) {
      expect(seedPacks.some((p) => p.categoryId === cat.id)).toBe(true);
      expect(partnerAnswerBanks[cat.id].length).toBeGreaterThan(0);
    }
  });

  it('pickPartnerAnswer is deterministic per seed and never empty', () => {
    for (const cat of categories) {
      const a = pickPartnerAnswer(cat.id as CategoryId, 42);
      expect(a).toBe(pickPartnerAnswer(cat.id as CategoryId, 42));
      expect(a.length).toBeGreaterThan(0);
    }
    expect(pickPartnerAnswer('silly', -7).length).toBeGreaterThan(0);
  });

  it('every pair sequence points at two real questions in its own pack', () => {
    const byId = new Map(seedPacks.flatMap((p) => p.questions.map((q) => [q.id, q] as const)));
    expect(pairSequences).toHaveLength(7);
    for (const pair of pairSequences) {
      const prediction = byId.get(pair.predictionQuestionId);
      const reality = byId.get(pair.realityQuestionId);
      expect(prediction, `${pair.id} prediction`).toBeDefined();
      expect(reality, `${pair.id} reality`).toBeDefined();
      expect(prediction!.packId).toBe(pair.packId);
      expect(reality!.packId).toBe(pair.packId);
      expect(prediction!.id).not.toBe(reality!.id);
    }
  });

  it('every grenade id is a real question', () => {
    const ids = new Set(seedPacks.flatMap((p) => p.questions.map((q) => q.id)));
    expect(grenadeQuestionIds).toHaveLength(5);
    for (const id of grenadeQuestionIds) expect(ids.has(id), id).toBe(true);
  });

  // A grenade without its framing is just a blunt question, which is the one
  // thing it must never be.
  it('every grenade carries the framing it is opened and closed with', () => {
    expect(grenades).toHaveLength(5);
    for (const g of grenades) {
      expect(g.frame.length, g.id).toBeGreaterThan(80);
      expect(g.beforeReveal.length, g.id).toBeGreaterThan(40);
      expect(g.afterReveal.length, g.id).toBeGreaterThan(40);
      expect(g.listenerScript.length, g.id).toBe(3);
      expect(g.pause.length, g.id).toBeGreaterThan(40);
      expect(g.title.length, g.id).toBeGreaterThan(5);
    }
  });

  // All five are intensity 3, so they already inherit the pass affordance and
  // the unhurried exit a Deep card gets.
  it('every grenade is a Deep card', () => {
    const byId = new Map(seedPacks.flatMap((p) => p.questions.map((q) => [q.id, q] as const)));
    for (const g of grenades) expect(byId.get(g.questionId)?.intensity, g.id).toBe(3);
  });
});
