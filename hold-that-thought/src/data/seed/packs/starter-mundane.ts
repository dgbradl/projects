import type { Question, QuestionPack } from '@/domain/types';

// Each starter pack file is shaped exactly like a future purchasable pack
// document — adding a pack is always "add one of these".
const packId = 'starter-mundane';

// Ordered lightest-first: intensity 1 is easy to answer over breakfast,
// 3 asks something of you even though the subject is ordinary.
const entries: { text: string; intensity: 1 | 2 | 3 }[] = [
  { text: 'What did you actually eat for lunch today?', intensity: 1 },
  { text: 'What tiny errand have you been putting off for weeks?', intensity: 1 },
  { text: 'What was the best part of your most boring day recently?', intensity: 1 },
  { text: 'Which household chore do you secretly not mind doing?', intensity: 1 },
  { text: 'What do you think about in the shower?', intensity: 2 },
  { text: 'What snack could you eat every day for a year?', intensity: 1 },
  { text: 'What was the last thing that made you laugh out loud when you were alone?', intensity: 1 },
  { text: 'If our kitchen could talk, what would it complain about?', intensity: 1 },
  { text: 'What song has been stuck in your head lately?', intensity: 1 },
  { text: 'What is your current small luxury — the little thing that feels fancy?', intensity: 1 },
  { text: 'What did you almost buy this week but didn’t?', intensity: 1 },
  { text: 'What time do you secretly wish we went to bed?', intensity: 2 },
  { text: 'Which room in our home feels most like you?', intensity: 1 },
  { text: 'What is the first thing you do when you get home, before anything else?', intensity: 1 },
  { text: 'Which of our regular takeaway orders would you quietly like to retire?', intensity: 1 },
  { text: 'What is the pettiest thing that ruined your mood this week?', intensity: 1 },
  { text: 'What noise do I make that you could identify from three rooms away?', intensity: 1 },
  { text: 'What is something in our house you would throw out tomorrow if I let you?', intensity: 1 },
  { text: 'What did you Google most recently?', intensity: 1 },
  { text: 'If today had a title, what would it be?', intensity: 1 },
  { text: 'What is the last small kindness a stranger did for you?', intensity: 1 },
  { text: 'What is on your phone screen right now that you would rather I not see — nothing scandalous, just embarrassing?', intensity: 2 },
  { text: 'What did you spend the most time thinking about today?', intensity: 2 },
  { text: 'What part of your morning is actually yours?', intensity: 2 },
  { text: 'When during the day do you most wish I were there?', intensity: 2 },
  { text: 'What is a chore you do that you do not think I notice?', intensity: 2 },
  { text: 'What ordinary moment from this week would you keep forever if you had to pick one?', intensity: 2 },
  { text: 'What part of your day do you get through rather than live?', intensity: 3 },
  { text: 'What routine of ours do you rely on more than you have ever said?', intensity: 3 },
  { text: 'On an average Tuesday, how happy are you — honestly?', intensity: 3 },
];

const questions: Question[] = entries.map((e, i) => ({
  id: `${packId}-q${i + 1}`,
  packId,
  categoryId: 'mundane',
  text: e.text,
  intensity: e.intensity,
}));

export const starterMundane: QuestionPack = {
  id: packId,
  title: 'Daily Bread',
  categoryId: 'mundane',
  description: 'The little everyday questions you forget to ask.',
  price: null,
  version: 2,
  questions,
};
