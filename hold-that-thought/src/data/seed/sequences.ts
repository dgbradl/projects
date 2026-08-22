// Card metadata from the enhanced question bank: which cards are which.
// A property of the seeded content, so it lives beside the content.
//
// pairSequences is read by toCards(), which collapses each pair's two
// questions into the single card they are asked, answered and revealed as.
//
// grenadeQuestionIds is not read yet. A future milestone will:
//   - grenadeQuestionIds: cards whose answers can change how a couple
//     understands the relationship. They must never appear in a random draw
//     without an explicit opt-in, and want a two-party consent step before
//     reveal — which is only meaningful once both partners are real accounts.
//
// seedContent.test.ts asserts every id below still exists, so re-ordering or
// re-wording a deck cannot silently break the mapping.

import type { PairSequence } from '@/domain/types';

export const pairSequences: PairSequence[] = [
  {
    id: 'P1',
    packId: 'starter-relationship',
    perception: 'When each partner feels closest',
    predictionQuestionId: 'starter-relationship-q35',
    realityQuestionId: 'starter-relationship-q36',
  },
  {
    id: 'P2',
    packId: 'starter-spicy',
    perception: 'How each partner signals desire',
    predictionQuestionId: 'starter-spicy-q33',
    realityQuestionId: 'starter-spicy-q34',
  },
  {
    id: 'P3',
    packId: 'starter-silly',
    perception: 'Which oddities are secretly adored',
    predictionQuestionId: 'starter-silly-q35',
    realityQuestionId: 'starter-silly-q36',
  },
  {
    id: 'P4',
    packId: 'starter-intimate',
    perception: 'The burden each partner is carrying',
    predictionQuestionId: 'starter-intimate-q35',
    realityQuestionId: 'starter-intimate-q36',
  },
  {
    id: 'P5',
    packId: 'starter-mundane',
    perception: 'The hardest part of an ordinary day',
    predictionQuestionId: 'starter-mundane-q35',
    realityQuestionId: 'starter-mundane-q36',
  },
  {
    id: 'P6',
    packId: 'starter-conflict',
    perception: 'What causes each partner to shut down',
    predictionQuestionId: 'starter-conflict-q35',
    realityQuestionId: 'starter-conflict-q36',
  },
  {
    id: 'P7',
    packId: 'starter-enhancing',
    perception: 'The support each partner needs to grow',
    predictionQuestionId: 'starter-enhancing-q35',
    realityQuestionId: 'starter-enhancing-q36',
  },
];

/**
 * G1–G5, in the bank's order. G2 and G5 already shipped ungated in the original
 * 210; G1, G3 and G4 arrive with the enhanced bank. All five are still drawable
 * today — gating them is the milestone this list exists for.
 */
export const grenadeQuestionIds: string[] = [
  'starter-relationship-q40', // G1 — five years without change
  'starter-spicy-q25', // G2 — honest answer to "how often"
  'starter-spicy-q39', // G3 — going along with something
  'starter-intimate-q41', // G4 — a truth that could change how you are seen
  'starter-conflict-q27', // G5 — the fight you have never had
];
