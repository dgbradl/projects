import type { Question, QuestionPack } from '@/domain/types';

const packId = 'starter-intimate';

const entries: { text: string; intensity: 1 | 2 | 3 }[] = [
  { text: 'When do you feel most like yourself?', intensity: 1 },
  { text: 'What is one thing you hope is still true about us in twenty years?', intensity: 1 },
  { text: 'When do you feel safest with me?', intensity: 2 },
  { text: 'What do you need from me when you are sad that you have trouble asking for?', intensity: 2 },
  { text: 'What is one thing you wish I understood about you without being told?', intensity: 2 },
  { text: 'What does "home" mean to you, honestly?', intensity: 2 },
  { text: 'What do you hope I never stop doing?', intensity: 2 },
  { text: 'Who do you become when you are exhausted, and what do you need from me then?', intensity: 2 },
  { text: 'What is something you are proud of that no one ever congratulated you for?', intensity: 2 },
  { text: 'What do you think happens after we die, and does it comfort you?', intensity: 2 },
  { text: 'What part of your life feels unfinished?', intensity: 2 },
  { text: 'When did you last feel truly known — and by whom?', intensity: 2 },
  { text: 'What have you learned about love from watching your parents?', intensity: 2 },
  { text: 'What is something you have never told anyone, but would tell me?', intensity: 3 },
  { text: 'What fear about us do you carry quietly?', intensity: 3 },
  { text: 'What part of yourself are you still learning to love?', intensity: 3 },
  { text: 'When did you last cry, and what was it really about?', intensity: 3 },
  { text: 'What childhood memory still shapes how you love?', intensity: 3 },
  { text: 'When have I hurt you that I might not even know about?', intensity: 3 },
  { text: 'What dream have you quietly given up on — and do you want it back?', intensity: 3 },
  { text: 'What do you believe about yourself that you know is not true?', intensity: 3 },
  { text: 'What is the loneliest you have ever felt?', intensity: 3 },
  { text: 'What did you need as a child that you did not get?', intensity: 3 },
  { text: 'What are you grieving right now, even quietly?', intensity: 3 },
  { text: 'What would you do differently if you knew I could not leave?', intensity: 3 },
  { text: 'What is a question you are afraid I will ask you?', intensity: 3 },
  { text: 'What do you forgive yourself for least?', intensity: 3 },
  { text: 'What would you want said at your funeral that no one would think to say?', intensity: 3 },
  { text: 'What is something you have wanted to ask me for a long time?', intensity: 3 },
  { text: 'When did you last feel unseen by me?', intensity: 3 },
];

const questions: Question[] = entries.map((e, i) => ({
  id: `${packId}-q${i + 1}`,
  packId,
  categoryId: 'intimate',
  text: e.text,
  intensity: e.intensity,
}));

export const starterIntimate: QuestionPack = {
  id: packId,
  title: 'By Candlelight',
  categoryId: 'intimate',
  description: 'The tender, unguarded questions.',
  price: null,
  version: 2,
  questions,
};
