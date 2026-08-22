import type { Question, QuestionPack } from '@/domain/types';

const packId = 'starter-enhancing';

// `id` is explicit and permanent, never derived from position — see the note in
// starter-mundane.ts. Reworded cards keep their id; retired ids are never reused.
const entries: { id: string; text: string; intensity: 1 | 2 | 3 }[] = [
  { id: 'q1', text: 'What is one habit we could start this month that future-us would thank us for?', intensity: 1 },
  { id: 'q2', text: 'How do you most like to be encouraged when you are chasing a goal?', intensity: 1 },
  { id: 'q3', text: 'What is something I could take off your plate this week?', intensity: 1 },
  { id: 'q4', text: 'What adventure should we save up for, even if it takes years?', intensity: 1 },
  { id: 'q5', text: 'What skill would you love for us to learn together?', intensity: 1 },
  { id: 'q6', text: 'What is one way we could make our weekday evenings feel less like a rerun?', intensity: 1 },
  { id: 'q7', text: 'How could we celebrate small wins better?', intensity: 1 },
  { id: 'q8', text: 'Where would spending a little more improve our life, and where would spending less feel like a relief?', intensity: 1 },
  { id: 'q9', text: 'What is one rule we could make about phones that we would actually keep?', intensity: 1 },
  { id: 'q10', text: 'What would make our home feel more like ours?', intensity: 1 },
  { id: 'q11', text: 'If we had a standing monthly ritual, what should it be?', intensity: 1 },
  { id: 'q31', text: 'What is one part of our life that could use a little more fun on purpose?', intensity: 1 },
  { id: 'q32', text: 'What would make next month feel meaningfully better than this one?', intensity: 1 },
  { id: 'q12', text: 'What does your ideal version of us look like five years from now?', intensity: 2 },
  { id: 'q41', text: 'What quality have you seen in another relationship that you would like us to build in our own way?', intensity: 2 },
  { id: 'q14', text: 'What is something kind I did once that you wish I would do again?', intensity: 2 },
  { id: 'q15', text: 'What part of our life together deserves more ceremony?', intensity: 2 },
  { id: 'q16', text: 'If we wrote a mission statement for our relationship, what is one line it must include?', intensity: 2 },
  { id: 'q17', text: 'What do you want to be true about your health a year from now?', intensity: 2 },
  { id: 'q18', text: 'What is a friendship of yours that deserves more of your time?', intensity: 2 },
  { id: 'q19', text: 'How would you like us to handle the next big decision differently?', intensity: 2 },
  { id: 'q20', text: 'What is something you want to get better at that has nothing to do with me?', intensity: 2 },
  { id: 'q21', text: 'What is one thing I could ask you about more often?', intensity: 2 },
  { id: 'q22', text: 'What is a goal of mine you would like to be more involved in?', intensity: 2 },
  { id: 'q23', text: 'What is one thing we do well that we should do deliberately instead of by accident?', intensity: 2 },
  { id: 'q24', text: 'What should we say yes to more, and what should we start saying no to?', intensity: 2 },
  { id: 'q33', text: 'What goal have you kept small because you are unsure how it would fit with our life?', intensity: 2 },
  { id: 'q34', text: 'What change would you like to make that you worry I might take personally?', intensity: 2 },
  { id: 'q35', text: 'What do you think I need most from you to become the person I want to be?', intensity: 2 },
  { id: 'q36', text: 'What do you actually need most from me to become the person you want to be?', intensity: 2 },
  { id: 'q25', text: 'What is a conversation we should schedule rather than keep avoiding?', intensity: 3 },
  { id: 'q26', text: 'What do you want our future to include that we have never seriously talked about?', intensity: 3 },
  { id: 'q27', text: 'Where in your life do you feel stuck, and what would unsticking look like?', intensity: 3 },
  { id: 'q28', text: 'How do you want to be treated on the worst day of your life?', intensity: 3 },
  { id: 'q29', text: 'What is something you have outgrown that we are still doing?', intensity: 3 },
  { id: 'q30', text: 'What is the best version of you, and what does that version need from me?', intensity: 3 },
  { id: 'q37', text: 'Where do you think our priorities are quietly starting to diverge?', intensity: 3 },
  { id: 'q38', text: 'What future decision do you suspect one of us wants and the other is avoiding?', intensity: 3 },
  { id: 'q39', text: 'What would you pursue if you knew I would not feel threatened or left behind by it?', intensity: 3 },
  { id: 'q40', text: 'What sacrifice are you willing to make for our future — and what sacrifice are you not willing to make?', intensity: 3 },
];

const questions: Question[] = entries.map((e) => ({
  id: `${packId}-${e.id}`,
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
  version: 3,
  questions,
};
