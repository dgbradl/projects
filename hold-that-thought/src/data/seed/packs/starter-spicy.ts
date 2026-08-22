import type { Question, QuestionPack } from '@/domain/types';

const packId = 'starter-spicy';

const entries: { text: string; intensity: 1 | 2 | 3 }[] = [
  { text: 'What outfit of mine do you wish I wore more often?', intensity: 1 },
  { text: 'Describe your idea of a perfect date night that ends very well.', intensity: 1 },
  { text: 'What is the most attractive thing I do without realizing it?', intensity: 1 },
  { text: 'What is your favourite thing to look at when we are together?', intensity: 1 },
  { text: 'What is the sexiest non-sexual thing I do?', intensity: 1 },
  { text: 'What do you wear when you are hoping I notice?', intensity: 1 },
  { text: 'What time of day do you wish we did this more often?', intensity: 1 },
  { text: 'Where in public have you thought about kissing me?', intensity: 2 },
  { text: 'What is a compliment about you in bed that you would love to hear?', intensity: 2 },
  { text: 'What memory of us do you replay the most?', intensity: 2 },
  { text: 'Slow and tender or urgent and breathless — what are you in the mood for lately?', intensity: 2 },
  { text: 'What would you love me to whisper to you at exactly the wrong moment?', intensity: 2 },
  { text: 'Where is the best place you have ever been kissed — on you, not on a map?', intensity: 2 },
  { text: 'What would you like more of that you have been too polite to ask for?', intensity: 2 },
  { text: 'Text or talk — how do you like being teased when we are apart?', intensity: 2 },
  { text: 'What is something I have done that you still think about at inconvenient moments?', intensity: 2 },
  { text: 'What do you want me to say when it is over?', intensity: 2 },
  { text: 'What is a boundary of yours I should know about but have never asked?', intensity: 2 },
  { text: 'If we had a hotel room and 48 hours, what is the plan?', intensity: 2 },
  { text: 'What makes you feel most wanted — the words, the touch, or the way I look at you?', intensity: 2 },
  { text: 'What is something new you have been curious to try with me?', intensity: 3 },
  { text: 'Describe, in detail, a fantasy starring the two of us.', intensity: 3 },
  { text: 'What do I do that drives you the most wild — and should do more of?', intensity: 3 },
  { text: 'If tonight had no rules, how would you want it to go?', intensity: 3 },
  { text: 'What is your honest answer to "how often" — and how close is it to ours?', intensity: 3 },
  { text: 'What would you like me to take charge of?', intensity: 3 },
  { text: 'What is something you like that you worry is strange?', intensity: 3 },
  { text: 'What part of your body do you wish I paid more attention to?', intensity: 3 },
  { text: 'What is a fantasy you would want to keep as only a fantasy?', intensity: 3 },
  { text: 'What is the one thing you have wanted to tell me about what you like, but never have?', intensity: 3 },
];

const questions: Question[] = entries.map((e, i) => ({
  id: `${packId}-q${i + 1}`,
  packId,
  categoryId: 'spicy',
  text: e.text,
  intensity: e.intensity,
}));

export const starterSpicy: QuestionPack = {
  id: packId,
  title: 'Slow Burn',
  categoryId: 'spicy',
  description: 'Heat, from a simmer to a boil. Answer honestly.',
  price: null,
  version: 2,
  questions,
};
