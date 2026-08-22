import type { QuestionPack } from '@/domain/types';

const packId = 'starter-silly';

const texts = [
  'If I were a sandwich, what sandwich would I be? Defend your answer.',
  'What animal do I most resemble first thing in the morning?',
  'You must replace one of your hands with a kitchen utensil. Which one and why?',
  'What would the title of our reality show be?',
  'Which of us would survive longer in a zombie movie, and how does the other one go?',
  'What is the dumbest hill you are willing to die on?',
  'If we robbed a bank, what would your job be in the heist?',
  'What smell do you weirdly love that you would never admit at a dinner party?',
  'What would I be famous for in a parallel universe?',
  'Invent a holiday for the two of us. What are its rituals?',
  'Which cartoon villain do you find a little bit relatable?',
  'If your love language were a food, what food would it be?',
];

export const starterSilly: QuestionPack = {
  id: packId,
  title: 'Banana Peel',
  categoryId: 'silly',
  description: 'Ridiculous questions with revealing answers.',
  price: null,
  version: 1,
  questions: texts.map((text, i) => ({
    id: `${packId}-q${i + 1}`,
    packId,
    categoryId: 'silly',
    text,
    intensity: 1,
  })),
};
