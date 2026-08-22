import type { Question, QuestionPack } from '@/domain/types';

const packId = 'starter-spicy';

const entries: { text: string; intensity: 1 | 2 | 3 }[] = [
  { text: 'What outfit of mine do you wish I wore more often?', intensity: 1 },
  { text: 'Describe your idea of a perfect date night that ends very well.', intensity: 1 },
  { text: 'What is the most attractive thing I do without realizing it?', intensity: 1 },
  { text: 'Where in public have you thought about kissing me?', intensity: 2 },
  { text: 'What is a compliment about you in bed that you would love to hear?', intensity: 2 },
  { text: 'What memory of us do you replay the most?', intensity: 2 },
  { text: 'Slow and tender or urgent and breathless — what are you in the mood for lately?', intensity: 2 },
  { text: 'What would you love me to whisper to you at exactly the wrong moment?', intensity: 2 },
  { text: 'What is something new you have been curious to try with me?', intensity: 3 },
  { text: 'Describe, in detail, a fantasy starring the two of us.', intensity: 3 },
  { text: 'What do I do that drives you the most wild — and should do more of?', intensity: 3 },
  { text: 'If tonight had no rules, how would you want it to go?', intensity: 3 },
];

export const starterSpicy: QuestionPack = {
  id: packId,
  title: 'Slow Burn',
  categoryId: 'spicy',
  description: 'Heat, from a simmer to a boil. Answer honestly.',
  price: null,
  version: 1,
  questions: entries.map(
    (e, i): Question => ({
      id: `${packId}-q${i + 1}`,
      packId,
      categoryId: 'spicy',
      text: e.text,
      intensity: e.intensity,
    })
  ),
};
