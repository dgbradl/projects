import type { QuestionPack } from '@/domain/types';

const packId = 'starter-conflict';

const texts = [
  'What is one small resentment we should clear up before it grows?',
  'When we argue, what do you actually need in that moment — space, or closeness?',
  'What do I do in disagreements that makes it harder for you to hear me?',
  'What is something you have been avoiding bringing up, and what makes it hard?',
  'What did your family teach you about arguing that you want to keep — or unlearn?',
  'What is an apology you are still waiting for, from anyone?',
  'What recurring argument of ours is really about something else? What?',
  'How can I make it easier for you to tell me when I have hurt you?',
  'What is something you were wrong about in a past fight but never said so?',
  'When we disagree about money, what is the fear underneath it for you?',
  'What would a "good fight" between us look like?',
  'What is one thing we could agree on right now to make the next hard conversation gentler?',
];

export const starterConflict: QuestionPack = {
  id: packId,
  title: 'Clearing the Air',
  categoryId: 'conflict',
  description: 'For saying the hard things gently — and hearing them.',
  price: null,
  version: 1,
  questions: texts.map((text, i) => ({
    id: `${packId}-q${i + 1}`,
    packId,
    categoryId: 'conflict',
    text,
    intensity: 2,
  })),
};
