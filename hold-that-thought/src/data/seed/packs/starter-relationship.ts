import type { QuestionPack } from '@/domain/types';

const packId = 'starter-relationship';

const texts = [
  'What moment made you think, "okay, this person is special"?',
  'What is a small thing I do that makes you feel loved?',
  'What tradition of ours do you hope we never lose?',
  'When did you last feel proud to be with me?',
  'What is something you want us to do together before the year ends?',
  'What do you think we are better at than most couples?',
  'What song will always be "our song" to you, even if we never said so?',
  'What did you think the first time you saw me?',
  'Which of my friends or family members surprised you by how much you like them?',
  'What is one way we have changed each other for the better?',
  'What would a perfect ordinary Sunday with me look like?',
  'What do you hope people say about us at our 50th anniversary?',
];

export const starterRelationship: QuestionPack = {
  id: packId,
  title: 'The Story of Us',
  categoryId: 'relationship',
  description: 'Questions about the two of you, past and future.',
  price: null,
  version: 1,
  questions: texts.map((text, i) => ({
    id: `${packId}-q${i + 1}`,
    packId,
    categoryId: 'relationship',
    text,
    intensity: 2,
  })),
};
