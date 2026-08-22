// Card metadata from the enhanced question bank that the app does not act on
// yet. Recorded here because it is a property of the seeded content — which
// card is which — and would otherwise live only in an external document.
//
// Nothing reads these yet. Two future milestones will:
//   - pairSequences: the locked prediction-vs-reality reveal. Both cards are
//     answered and sealed before either is shown; the reveal displays each
//     prediction beside the answer it tried to predict, with no scoring.
//   - grenadeQuestionIds: cards whose answers can change how a couple
//     understands the relationship. They must never appear in a random draw
//     without an explicit opt-in, and want a two-party consent step before
//     reveal — which is only meaningful once both partners are real accounts.
//
// seedContent.test.ts asserts every id below still exists, so re-ordering or
// re-wording a deck cannot silently break the mapping.

export interface PairSequence {
  id: string;
  packId: string;
  /** What the prediction is testing, for the future reveal header. */
  perception: string;
  /** Answered and sealed first: what you think your partner's answer will be. */
  predictionQuestionId: string;
  /** Answered and sealed second: your own answer. */
  realityQuestionId: string;
}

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
