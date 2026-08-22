import type { Question, QuestionPack } from '@/domain/types';

const packId = 'starter-conflict';

const entries: { text: string; intensity: 1 | 2 | 3 }[] = [
  { text: 'When we argue, what do you actually need in that moment — space, or closeness?', intensity: 1 },
  { text: 'What would a "good fight" between us look like?', intensity: 1 },
  { text: 'What is one thing we could agree on right now to make the next hard conversation gentler?', intensity: 1 },
  { text: 'What is your first physical sign that you are getting upset — and can I learn to spot it?', intensity: 1 },
  { text: 'Do you want to be fixed, heard, or left alone? Rank them.', intensity: 1 },
  { text: 'How long do you actually need before you can talk again?', intensity: 1 },
  { text: 'What is one small resentment we should clear up before it grows?', intensity: 2 },
  { text: 'What do I do in disagreements that makes it harder for you to hear me?', intensity: 2 },
  { text: 'What did your family teach you about arguing that you want to keep — or unlearn?', intensity: 2 },
  { text: 'What is an apology you are still waiting for, from anyone?', intensity: 2 },
  { text: 'How can I make it easier for you to tell me when I have hurt you?', intensity: 2 },
  { text: 'What is something you were wrong about in a past fight but never said so?', intensity: 2 },
  { text: 'What phrase of mine shuts you down instantly?', intensity: 2 },
  { text: 'What is a criticism of me that you think is fair?', intensity: 2 },
  { text: 'What is a criticism of you from me that you think is unfair?', intensity: 2 },
  { text: 'When we are not speaking, what are you hoping I will do?', intensity: 2 },
  { text: 'What household imbalance bothers you more than you let on?', intensity: 2 },
  { text: 'What is something my family does that quietly bothers you?', intensity: 2 },
  { text: 'What do you need to hear from me to consider something actually resolved?', intensity: 2 },
  { text: 'What would help you believe me the next time I say I am sorry?', intensity: 2 },
  { text: 'What is something you have been avoiding bringing up, and what makes it hard?', intensity: 3 },
  { text: 'What recurring argument of ours is really about something else? What?', intensity: 3 },
  { text: 'When we disagree about money, what is the fear underneath it for you?', intensity: 3 },
  { text: 'What do you do when you are angry that you are not proud of?', intensity: 3 },
  { text: 'Where do you think I take you for granted?', intensity: 3 },
  { text: 'What do you wish I would stop apologising for and just change?', intensity: 3 },
  { text: 'What is a fight we have never had but probably should?', intensity: 3 },
  { text: 'What is a boundary you have set that I keep stepping over?', intensity: 3 },
  { text: 'When have you pretended to be fine with something for my sake?', intensity: 3 },
  { text: 'What is the thing you say in your head during arguments but never out loud?', intensity: 3 },
];

const questions: Question[] = entries.map((e, i) => ({
  id: `${packId}-q${i + 1}`,
  packId,
  categoryId: 'conflict',
  text: e.text,
  intensity: e.intensity,
}));

export const starterConflict: QuestionPack = {
  id: packId,
  title: 'Clearing the Air',
  categoryId: 'conflict',
  description: 'For saying the hard things gently — and hearing them.',
  price: null,
  version: 2,
  questions,
};
