import type { Question, QuestionPack } from '@/domain/types';

const packId = 'starter-silly';

const entries: { text: string; intensity: 1 | 2 | 3 }[] = [
  { text: 'If I were a sandwich, what sandwich would I be? Defend your answer.', intensity: 1 },
  { text: 'What animal do I most resemble first thing in the morning?', intensity: 1 },
  { text: 'You must replace one of your hands with a kitchen utensil. Which one and why?', intensity: 1 },
  { text: 'What would the title of our reality show be?', intensity: 1 },
  { text: 'Which of us would survive longer in a zombie movie, and how does the other one go?', intensity: 1 },
  { text: 'What is the dumbest hill you are willing to die on?', intensity: 1 },
  { text: 'If we robbed a bank, what would your job be in the heist?', intensity: 1 },
  { text: 'What smell do you weirdly love that you would never admit at a dinner party?', intensity: 1 },
  { text: 'What would I be famous for in a parallel universe?', intensity: 1 },
  { text: 'Invent a holiday for the two of us. What are its rituals?', intensity: 1 },
  { text: 'Which cartoon villain do you find a little bit relatable?', intensity: 1 },
  { text: 'What is the worst possible name for a boat, and which one would you actually pick?', intensity: 1 },
  { text: 'You get one superpower but it must be mildly useless. What is it?', intensity: 1 },
  { text: 'What would my villain origin story be?', intensity: 1 },
  { text: 'Which household appliance would betray us first?', intensity: 1 },
  { text: 'If we had to enter a talent show tomorrow, what is our act?', intensity: 1 },
  { text: 'Rank our friends by how well they would handle finding out we are secretly spies.', intensity: 1 },
  { text: 'Describe me as a weather forecast.', intensity: 1 },
  { text: 'What is a completely fake fact you could convince me of in under a minute?', intensity: 1 },
  { text: 'What would your celebrity gossip headline be this week?', intensity: 1 },
  { text: 'If your love language were a food, what food would it be?', intensity: 2 },
  { text: 'What is the most unhinged thing in your search history that you can defend?', intensity: 2 },
  { text: 'What food would you give up sex for, for one year?', intensity: 2 },
  { text: 'What is the pettiest reason you have ever been proud of yourself?', intensity: 2 },
  { text: 'If our relationship were a board game, what are the rules and how does someone win?', intensity: 2 },
  { text: 'Which of my habits would you put on a museum plaque?', intensity: 2 },
  { text: 'If you had to get a tattoo of something about me, what and where?', intensity: 2 },
  { text: 'What is a compliment you have never given me because it sounds too stupid out loud?', intensity: 3 },
  { text: 'What is the most embarrassing thing you have done because you liked me?', intensity: 3 },
  { text: 'What do you do when you are alone that you would be mortified for me to walk in on?', intensity: 3 },
];

const questions: Question[] = entries.map((e, i) => ({
  id: `${packId}-q${i + 1}`,
  packId,
  categoryId: 'silly',
  text: e.text,
  intensity: e.intensity,
}));

export const starterSilly: QuestionPack = {
  id: packId,
  title: 'Banana Peel',
  categoryId: 'silly',
  description: 'Ridiculous questions with revealing answers.',
  price: null,
  version: 2,
  questions,
};
