import type { CategoryId, PairSequence, QuestionPack } from './types';

// What a deck deals. Normally one card is one question — but a pair's two
// questions are a single card, because they are asked, answered and revealed
// together. Anything that draws from a deck (the deck screen, its counts,
// surprise me, the ask screen) must go through toCards(); reading
// pack.questions directly would let half a pair be asked on its own, which
// makes the prediction pointless and the reality half a non-sequitur.
export interface Card {
  /** The question id this card is asked by. For a pair, its prediction half. */
  id: string;
  categoryId: CategoryId;
  intensity: 1 | 2 | 3;
  /** One prompt normally; for a pair, prediction first, then reality. */
  parts: string[];
  /** 'P1'…'P7' for a pair, null otherwise. */
  pairId: string | null;
  /** What the pair is testing; null for a single-prompt card. */
  perception: string | null;
}

/**
 * Collapse packs into their deck order, pairs folded into one card each.
 *
 * A pair takes the position of its prediction half and its reality half drops
 * out of the deck, so decks shrink by one card per pair. A pair whose halves
 * have been retired or re-ordered simply does not form — both questions stay
 * in the deck as ordinary cards rather than the deck losing them.
 */
export function toCards(packs: QuestionPack[], pairs: PairSequence[]): Card[] {
  const byPrediction = new Map(pairs.map((p) => [p.predictionQuestionId, p]));
  const realityIds = new Set(pairs.map((p) => p.realityQuestionId));
  const questionsById = new Map(packs.flatMap((p) => p.questions).map((q) => [q.id, q]));

  const cards: Card[] = [];
  for (const pack of packs) {
    for (const question of pack.questions) {
      const pair = byPrediction.get(question.id);
      const reality = pair ? questionsById.get(pair.realityQuestionId) : undefined;

      // The reality half was dealt as part of its pair already.
      if (!pair && realityIds.has(question.id) && hasBothHalves(questionsById, pairs, question.id)) {
        continue;
      }

      if (pair && reality) {
        cards.push({
          id: question.id,
          categoryId: question.categoryId,
          // A pair asks as much as its heavier half.
          intensity: Math.max(question.intensity, reality.intensity) as 1 | 2 | 3,
          parts: [question.text, reality.text],
          pairId: pair.id,
          perception: pair.perception,
        });
        continue;
      }

      cards.push({
        id: question.id,
        categoryId: question.categoryId,
        intensity: question.intensity,
        parts: [question.text],
        pairId: null,
        perception: null,
      });
    }
  }
  return cards;
}

/** True when the pair owning `realityId` still has both of its questions. */
function hasBothHalves(
  questionsById: Map<string, unknown>,
  pairs: PairSequence[],
  realityId: string
): boolean {
  const pair = pairs.find((p) => p.realityQuestionId === realityId);
  return pair !== undefined && questionsById.has(pair.predictionQuestionId);
}

export function findCard(cards: Card[], id: string): Card | undefined {
  return cards.find((c) => c.id === id);
}

export function cardsIn(cards: Card[], categoryId: CategoryId): Card[] {
  return cards.filter((c) => c.categoryId === categoryId);
}
