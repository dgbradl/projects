import type { Question, QuestionPack } from '@/domain/types';

const packId = 'starter-relationship';

// `id` is explicit and permanent, never derived from position — see the note in
// starter-mundane.ts. Reworded cards keep their id; retired ids are never reused.
const entries: { id: string; text: string; intensity: 1 | 2 | 3 }[] = [
  { id: 'q1', text: 'What is a small thing I do that makes you feel loved?', intensity: 1 },
  { id: 'q2', text: 'What tradition of ours do you hope we never lose?', intensity: 1 },
  { id: 'q3', text: 'What is something you have been hoping we would make time for before the year ends?', intensity: 1 },
  { id: 'q4', text: 'What song will always be "our song" to you, even if we never said so?', intensity: 1 },
  { id: 'q5', text: 'What did you think the first time you saw me?', intensity: 1 },
  { id: 'q41', text: 'What part of my world were you surprised to feel at home in?', intensity: 1 },
  { id: 'q7', text: 'What would a perfect ordinary Sunday with me look like?', intensity: 1 },
  { id: 'q8', text: 'What is the story about us you most like telling other people?', intensity: 1 },
  { id: 'q9', text: 'Which photo of us means the most to you, and what do you remember that the photo missed?', intensity: 1 },
  { id: 'q10', text: 'If you had one sentence to describe what it feels like to be us, what would you say?', intensity: 1 },
  { id: 'q31', text: 'What ordinary moment between us has felt especially good lately?', intensity: 1 },
  { id: 'q32', text: 'When someone asks why we work, what is the first thing you want to say?', intensity: 1 },
  { id: 'q11', text: 'What moment made you think, "okay, this person is special"?', intensity: 2 },
  { id: 'q12', text: 'When did you last feel proud to be with me?', intensity: 2 },
  { id: 'q13', text: 'Where do you think we work unusually well as a team?', intensity: 2 },
  { id: 'q14', text: 'What is one way we have changed each other for the better?', intensity: 2 },
  { id: 'q42', text: 'Fifty years from now, what do you hope still feels unmistakably like us?', intensity: 2 },
  { id: 'q16', text: 'What was the exact moment you knew you wanted to say "I love you"?', intensity: 2 },
  { id: 'q43', text: 'Which hard moment between us taught you something worth keeping?', intensity: 2 },
  { id: 'q18', text: 'What did you misunderstand about me at first, and when did that change?', intensity: 2 },
  { id: 'q19', text: 'What is a version of our life we almost had?', intensity: 2 },
  { id: 'q20', text: 'What do you miss about the early days that we could bring back?', intensity: 2 },
  { id: 'q21', text: 'When have you felt most like a team with me?', intensity: 2 },
  { id: 'q22', text: 'What do you think I love most about you?', intensity: 2 },
  { id: 'q23', text: 'What is the kindest thing I have ever said to you?', intensity: 2 },
  { id: 'q33', text: 'What part of our relationship feels strongest right now, and what has made it strong?', intensity: 2 },
  { id: 'q34', text: 'What change in us have you noticed but not mentioned yet?', intensity: 2 },
  { id: 'q35', text: 'What do you think I would say is the moment I feel closest to you?', intensity: 2 },
  { id: 'q36', text: 'In what kind of moment do you actually feel closest to me?', intensity: 2 },
  { id: 'q24', text: 'What has been the hardest year for us, and what got us through it?', intensity: 3 },
  { id: 'q25', text: 'What is something you gave up or changed for us that you wish I understood better?', intensity: 3 },
  { id: 'q26', text: 'Where do you feel us drifting, even slightly?', intensity: 3 },
  { id: 'q27', text: 'What promise have we made without ever saying it out loud?', intensity: 3 },
  { id: 'q28', text: 'What do you need more of from me right now than you did a year ago?', intensity: 3 },
  { id: 'q29', text: 'What would you want me to remember about you if your memory went first?', intensity: 3 },
  { id: 'q30', text: 'What is the thing about us you would fight hardest to protect?', intensity: 3 },
  { id: 'q37', text: 'What do you miss about who you were before we became "us"?', intensity: 3 },
  { id: 'q38', text: 'When have you felt lonely beside me, even though we were together?', intensity: 3 },
  { id: 'q39', text: 'What part of our future are you less certain about than you have let on?', intensity: 3 },
  { id: 'q40', text: 'If nothing about our relationship changed for five years, what would worry you most?', intensity: 3 },
];

const questions: Question[] = entries.map((e) => ({
  id: `${packId}-${e.id}`,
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
  version: 3,
  questions,
};
