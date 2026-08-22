import type { QuestionPack } from '@/domain/types';

const packId = 'starter-enhancing';

const texts = [
  'What is one habit we could start this month that future-us would thank us for?',
  'How do you most like to be encouraged when you are chasing a goal?',
  'What is something I could take off your plate this week?',
  'What adventure should we save up for, even if it takes years?',
  'What skill would you love for us to learn together?',
  'What does your ideal version of us look like five years from now?',
  'What is one way we could make our weekday evenings feel less like a rerun?',
  'Who is a couple we admire, and what do they do that we could steal?',
  'What is something kind I did once that you wish I would do again?',
  'How could we celebrate small wins better?',
  'What part of our life together deserves more ceremony?',
  'If we wrote a mission statement for our relationship, what is one line it must include?',
];

export const starterEnhancing: QuestionPack = {
  id: packId,
  title: 'Growing Together',
  categoryId: 'enhancing',
  description: 'Build the relationship you both want, on purpose.',
  price: null,
  version: 1,
  questions: texts.map((text, i) => ({
    id: `${packId}-q${i + 1}`,
    packId,
    categoryId: 'enhancing',
    text,
    intensity: 2,
  })),
};
