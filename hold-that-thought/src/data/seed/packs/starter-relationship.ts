import type { Question, QuestionPack } from '@/domain/types';

const packId = 'starter-relationship';

const entries: { text: string; intensity: 1 | 2 | 3 }[] = [
  { text: 'What is a small thing I do that makes you feel loved?', intensity: 1 },
  { text: 'What tradition of ours do you hope we never lose?', intensity: 1 },
  { text: 'What is something you want us to do together before the year ends?', intensity: 1 },
  { text: 'What song will always be "our song" to you, even if we never said so?', intensity: 1 },
  { text: 'What did you think the first time you saw me?', intensity: 1 },
  { text: 'Which of my friends or family members surprised you by how much you like them?', intensity: 1 },
  { text: 'What would a perfect ordinary Sunday with me look like?', intensity: 1 },
  { text: 'What is the story about us you most like telling other people?', intensity: 1 },
  { text: 'Which photograph of us is your favourite, and what is happening just outside the frame?', intensity: 1 },
  { text: 'If you had to explain our relationship to a stranger in one sentence, what is it?', intensity: 1 },
  { text: 'What moment made you think, "okay, this person is special"?', intensity: 2 },
  { text: 'When did you last feel proud to be with me?', intensity: 2 },
  { text: 'What do you think we are better at than most couples?', intensity: 2 },
  { text: 'What is one way we have changed each other for the better?', intensity: 2 },
  { text: 'What do you hope people say about us at our 50th anniversary?', intensity: 2 },
  { text: 'What was the exact moment you knew you wanted to say "I love you"?', intensity: 2 },
  { text: 'Which of our arguments do you now find funny?', intensity: 2 },
  { text: 'What did you get wrong about me at the start?', intensity: 2 },
  { text: 'What is a version of our life we almost had?', intensity: 2 },
  { text: 'What do you miss about the early days that we could bring back?', intensity: 2 },
  { text: 'When have you felt most like a team with me?', intensity: 2 },
  { text: 'What do you think I love most about you?', intensity: 2 },
  { text: 'What is the kindest thing I have ever said to you?', intensity: 2 },
  { text: 'What has been the hardest year for us, and what got us through it?', intensity: 3 },
  { text: 'What is something I gave up for you that you have never properly thanked me for?', intensity: 3 },
  { text: 'Where do you feel us drifting, even slightly?', intensity: 3 },
  { text: 'What promise have we made without ever saying it out loud?', intensity: 3 },
  { text: 'What do you need more of from me right now than you did a year ago?', intensity: 3 },
  { text: 'What would you want me to remember about you if your memory went first?', intensity: 3 },
  { text: 'What is the thing about us you would fight hardest to protect?', intensity: 3 },
];

const questions: Question[] = entries.map((e, i) => ({
  id: `${packId}-q${i + 1}`,
  packId,
  categoryId: 'relationship',
  text: e.text,
  intensity: e.intensity,
}));

export const starterRelationship: QuestionPack = {
  id: packId,
  title: 'The Story of Us',
  categoryId: 'relationship',
  description: 'Questions about the two of you, past and future.',
  price: null,
  version: 2,
  questions,
};
