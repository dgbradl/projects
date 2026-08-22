import { describe, expect, it } from 'vitest';

import { categories, partnerAnswerBanks, pickPartnerAnswer, seedPacks } from '@/data/seed';
import type { CategoryId } from '@/domain/types';

describe('seed content', () => {
  it('ships 7 categories and 7 starter packs', () => {
    expect(categories).toHaveLength(7);
    expect(seedPacks).toHaveLength(7);
  });

  it('every pack has 30 well-formed free questions in its own category', () => {
    for (const pack of seedPacks) {
      expect(pack.questions).toHaveLength(30);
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
});
