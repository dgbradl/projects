import type { QuestionPack } from '@/domain/types';

const packId = 'starter-intimate';

const texts = [
  'What is something you have never told anyone, but would tell me?',
  'When do you feel safest with me?',
  'What fear about us do you carry quietly?',
  'What part of yourself are you still learning to love?',
  'When did you last cry, and what was it really about?',
  'What do you need from me when you are sad that you have trouble asking for?',
  'What childhood memory still shapes how you love?',
  'What is one thing you wish I understood about you without being told?',
  'What does "home" mean to you, honestly?',
  'When have I hurt you that I might not even know about?',
  'What dream have you quietly given up on — and do you want it back?',
  'What do you hope I never stop doing?',
];

export const starterIntimate: QuestionPack = {
  id: packId,
  title: 'By Candlelight',
  categoryId: 'intimate',
  description: 'The tender, unguarded questions.',
  price: null,
  version: 1,
  questions: texts.map((text, i) => ({
    id: `${packId}-q${i + 1}`,
    packId,
    categoryId: 'intimate',
    text,
    intensity: 3,
  })),
};
