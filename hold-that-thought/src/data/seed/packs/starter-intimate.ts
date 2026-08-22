import type { Question, QuestionPack } from '@/domain/types';

const packId = 'starter-intimate';

// `id` is explicit and permanent, never derived from position — see the note in
// starter-mundane.ts. Reworded cards keep their id; retired ids are never reused.
const entries: { id: string; text: string; intensity: 1 | 2 | 3 }[] = [
  { id: 'q1', text: 'When do you feel most like yourself?', intensity: 1 },
  { id: 'q2', text: 'What is one thing you hope is still true about us in twenty years?', intensity: 1 },
  { id: 'q31', text: 'What part of yourself has felt most alive lately?', intensity: 1 },
  { id: 'q32', text: 'What is something tender you have noticed about me recently?', intensity: 1 },
  { id: 'q3', text: 'When do you feel safest with me?', intensity: 2 },
  { id: 'q4', text: 'What do you need from me when you are sad that you have trouble asking for?', intensity: 2 },
  { id: 'q5', text: 'What is one thing you wish I understood about you without being told?', intensity: 2 },
  { id: 'q6', text: 'What does "home" mean to you, honestly?', intensity: 2 },
  { id: 'q7', text: 'What do you hope I never stop doing?', intensity: 2 },
  { id: 'q8', text: 'Who do you become when you are exhausted, and what do you need from me then?', intensity: 2 },
  { id: 'q9', text: 'What is something you are proud of that no one ever congratulated you for?', intensity: 2 },
  { id: 'q10', text: 'What do you think happens after we die, and does it comfort you?', intensity: 2 },
  { id: 'q11', text: 'What part of your life feels unfinished?', intensity: 2 },
  { id: 'q12', text: 'When do you feel most truly known by me, and when do you not?', intensity: 2 },
  { id: 'q13', text: 'What have you learned about love from watching your parents?', intensity: 2 },
  { id: 'q33', text: 'What is taking more out of you lately than I probably realize?', intensity: 2 },
  { id: 'q34', text: 'What do you wish I asked you about more often?', intensity: 2 },
  { id: 'q35', text: 'What burden do you think I believe is weighing on you most right now?', intensity: 2 },
  { id: 'q36', text: 'What is actually weighing on you most right now?', intensity: 2 },
  { id: 'q14', text: 'What is something important about you that you rarely let yourself say out loud?', intensity: 3 },
  { id: 'q15', text: 'What fear about us do you carry quietly?', intensity: 3 },
  { id: 'q16', text: 'What part of yourself are you still learning to love?', intensity: 3 },
  { id: 'q17', text: 'When did you last cry, and what was it really about?', intensity: 3 },
  { id: 'q18', text: 'What childhood memory still shapes how you love?', intensity: 3 },
  { id: 'q19', text: 'When have I hurt you that I might not even know about?', intensity: 3 },
  { id: 'q20', text: 'What dream have you quietly given up on — and do you want it back?', intensity: 3 },
  { id: 'q21', text: 'What unkind thing do you sometimes tell yourself, even though part of you knows better?', intensity: 3 },
  { id: 'q22', text: 'What is the loneliest you have ever felt?', intensity: 3 },
  { id: 'q23', text: 'What did you need as a child that you did not get?', intensity: 3 },
  { id: 'q24', text: 'What are you grieving right now, even quietly?', intensity: 3 },
  { id: 'q41', text: 'What have you held back because part of you fears it could change how I see you — or us?', intensity: 3 },
  { id: 'q26', text: 'What is a question you are afraid I will ask you?', intensity: 3 },
  { id: 'q27', text: 'What are you still struggling to forgive yourself for?', intensity: 3 },
  { id: 'q28', text: 'What would you want said at your funeral that no one would think to say?', intensity: 3 },
  { id: 'q29', text: 'What is something you have wanted to ask me for a long time?', intensity: 3 },
  { id: 'q30', text: 'When did you last feel unseen by me?', intensity: 3 },
  { id: 'q37', text: 'What part of your life are you afraid I quietly judge?', intensity: 3 },
  { id: 'q38', text: 'What are you pretending not to be sad about?', intensity: 3 },
  { id: 'q39', text: 'When do you feel you have to be smaller, easier, or less needy with me?', intensity: 3 },
  { id: 'q40', text: 'What truth about yourself are you still deciding whether you are ready to share with me?', intensity: 3 },
];

const questions: Question[] = entries.map((e) => ({
  id: `${packId}-${e.id}`,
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
  version: 3,
  questions,
};
