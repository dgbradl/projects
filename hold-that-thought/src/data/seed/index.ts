import type { QuestionPack } from '@/domain/types';

import { starterConflict } from './packs/starter-conflict';
import { starterEnhancing } from './packs/starter-enhancing';
import { starterIntimate } from './packs/starter-intimate';
import { starterMundane } from './packs/starter-mundane';
import { starterRelationship } from './packs/starter-relationship';
import { starterSilly } from './packs/starter-silly';
import { starterSpicy } from './packs/starter-spicy';

export { categories } from './categories';
export { genericPartnerAnswers, partnerAnswerBanks, pickPartnerAnswer } from './partnerAnswers';
export { grenadeQuestionIds, pairSequences, type PairSequence } from './sequences';

export const seedPacks: QuestionPack[] = [
  starterMundane,
  starterSilly,
  starterRelationship,
  starterSpicy,
  starterIntimate,
  starterConflict,
  starterEnhancing,
];
