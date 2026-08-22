import type { Question, QuestionPack } from '@/domain/types';

const packId = 'starter-enhancing';

const entries: { text: string; intensity: 1 | 2 | 3 }[] = [
  { text: 'What is one habit we could start this month that future-us would thank us for?', intensity: 1 },
  { text: 'How do you most like to be encouraged when you are chasing a goal?', intensity: 1 },
  { text: 'What is something I could take off your plate this week?', intensity: 1 },
  { text: 'What adventure should we save up for, even if it takes years?', intensity: 1 },
  { text: 'What skill would you love for us to learn together?', intensity: 1 },
  { text: 'What is one way we could make our weekday evenings feel less like a rerun?', intensity: 1 },
  { text: 'How could we celebrate small wins better?', intensity: 1 },
  { text: 'What is one thing we should spend more money on, and one we should stop?', intensity: 1 },
  { text: 'What is one rule we could make about phones that we would actually keep?', intensity: 1 },
  { text: 'What would make our home feel more like ours?', intensity: 1 },
  { text: 'If we had a standing monthly ritual, what should it be?', intensity: 1 },
  { text: 'What does your ideal version of us look like five years from now?', intensity: 2 },
  { text: 'Who is a couple we admire, and what do they do that we could steal?', intensity: 2 },
  { text: 'What is something kind I did once that you wish I would do again?', intensity: 2 },
  { text: 'What part of our life together deserves more ceremony?', intensity: 2 },
  { text: 'If we wrote a mission statement for our relationship, what is one line it must include?', intensity: 2 },
  { text: 'What do you want to be true about your health a year from now?', intensity: 2 },
  { text: 'What is a friendship of yours that deserves more of your time?', intensity: 2 },
  { text: 'How would you like us to handle the next big decision differently?', intensity: 2 },
  { text: 'What is something you want to get better at that has nothing to do with me?', intensity: 2 },
  { text: 'What is one thing I could ask you about more often?', intensity: 2 },
  { text: 'What is a goal of mine you would like to be more involved in?', intensity: 2 },
  { text: 'What is one thing we do well that we should do deliberately instead of by accident?', intensity: 2 },
  { text: 'What should we say yes to more, and what should we start saying no to?', intensity: 2 },
  { text: 'What is a conversation we should schedule rather than keep avoiding?', intensity: 3 },
  { text: 'What do you want our future to include that we have never seriously talked about?', intensity: 3 },
  { text: 'Where in your life do you feel stuck, and what would unsticking look like?', intensity: 3 },
  { text: 'How do you want to be treated on the worst day of your life?', intensity: 3 },
  { text: 'What is something you have outgrown that we are still doing?', intensity: 3 },
  { text: 'What is the best version of you, and what does that version need from me?', intensity: 3 },
];

const questions: Question[] = entries.map((e, i) => ({
  id: `${packId}-q${i + 1}`,
  packId,
  categoryId: 'enhancing',
  text: e.text,
  intensity: e.intensity,
}));

export const starterEnhancing: QuestionPack = {
  id: packId,
  title: 'Growing Together',
  categoryId: 'enhancing',
  description: 'Build the relationship you both want, on purpose.',
  price: null,
  version: 2,
  questions,
};
