import type { QuestionPack } from '@/domain/types';

// Each starter pack file is shaped exactly like a future purchasable pack
// document — adding a pack is always "add one of these".
const packId = 'starter-mundane';

const texts = [
  'What did you actually eat for lunch today?',
  'What tiny errand have you been putting off for weeks?',
  'What was the best part of your most boring day recently?',
  'Which household chore do you secretly not mind doing?',
  'What do you think about in the shower?',
  'What snack could you eat every day for a year?',
  'What was the last thing that made you laugh out loud when you were alone?',
  'If our kitchen could talk, what would it complain about?',
  'What song has been stuck in your head lately?',
  'What is your current small luxury — the little thing that feels fancy?',
  'What did you almost buy this week but didn’t?',
  'What time do you secretly wish we went to bed?',
];

export const starterMundane: QuestionPack = {
  id: packId,
  title: 'Daily Bread',
  categoryId: 'mundane',
  description: 'The little everyday questions you forget to ask.',
  price: null,
  version: 1,
  questions: texts.map((text, i) => ({
    id: `${packId}-q${i + 1}`,
    packId,
    categoryId: 'mundane',
    text,
    intensity: 1,
  })),
};
