// Card metadata from the enhanced question bank: which cards are which.
// A property of the seeded content, so it lives beside the content.
//
// pairSequences is read by toCards(), which collapses each pair's two
// questions into the single card they are asked, answered and revealed as.
//
// grenades carry the framing each of those cards is opened and closed with.
// They are kept out of every deal unless the couple has turned them on. The
// remaining piece is the two-party "we both agree" step before the reveal,
// which only means something once both partners are real accounts.
//
// seedContent.test.ts asserts every id below still exists, so re-ordering or
// re-wording a deck cannot silently break the mapping.

import type { Grenade, PairSequence } from '@/domain/types';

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

// Carried by every grenade, so a card is self-describing wherever it is read.
const universal = {
  frame:
    'This question may bring up something hard to hear. Either of you may pass, ' +
    'now or after answering. Before you open it, agree to read both answers fully, ' +
    'not to interrupt, and not to argue with the wording. The first goal is ' +
    'understanding — not resolving everything tonight.',
  listenerScript: [
    '“What I hear you saying is…”',
    '“Did I get that right?”',
    '“Do you want me to understand, comfort you, or talk about a next step?”',
  ],
  pause:
    'Either of you can pause. Say when you will come back to it — later tonight, ' +
    'tomorrow morning, a specific time — so a pause does not become an escape hatch.',
};

/**
 * G1–G5, in the bank's order. G2 and G5 already shipped ungated in the original
 * 210; G1, G3 and G4 arrived with the enhanced bank.
 */
export const grenades: Grenade[] = [
  {
    ...universal,
    id: 'G1',
    questionId: 'starter-relationship-q40',
    title: 'Five years without change',
    beforeReveal:
      'Naming a worry is not the same as predicting failure, and it is not a threat to leave.',
    afterReveal:
      'Each of you name one thing you want to protect and one small change you would be ' +
      'willing to try. This is not a five-year contract.',
  },
  {
    ...universal,
    id: 'G2',
    questionId: 'starter-spicy-q25',
    title: 'An honest answer to “how often”',
    beforeReveal: 'Neither answer creates an obligation. Desire is information, not a quota.',
    afterReveal:
      'Talk first about what helps each of you want and enjoy sex. Do not bargain over a ' +
      'number while either of you feels rejected or pressured.',
  },
  {
    ...universal,
    id: 'G3',
    questionId: 'starter-spicy-q39',
    title: 'Going along with something',
    beforeReveal:
      'Either of you may pass without explanation. Agree now that anything named stops ' +
      'immediately, and stays off the table unless the person who named it clearly asks to ' +
      'revisit it.',
    afterReveal:
      'The first thing to say is “thank you for telling me — you do not have to do that ' +
      'again.” Do not debate past signals, ask for reassurance, or make them manage your ' +
      'feelings about it.',
  },
  {
    ...universal,
    id: 'G4',
    questionId: 'starter-intimate-q41',
    title: 'A truth that could change how you are seen',
    beforeReveal:
      'This is an invitation, not a demand. “There is something, but I am not ready to ' +
      'share it” is a complete answer.',
    afterReveal:
      'Ask what can be talked about tonight and what needs more time. Do not press for ' +
      'details beyond what was offered freely.',
  },
  {
    ...universal,
    id: 'G5',
    questionId: 'starter-conflict-q27',
    title: 'The fight you have never had',
    beforeReveal:
      'One issue each, not a list of charges. Describe the issue without assigning a motive.',
    afterReveal:
      'Pick one answer to understand first. Two uninterrupted minutes each, then decide ' +
      'whether to keep going tonight or put a time on it.',
  },
];

/** Just the ids, for anything that only needs to know whether a card is one. */
export const grenadeQuestionIds: string[] = grenades.map((g) => g.questionId);
