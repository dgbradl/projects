import type { Question, QuestionPack } from '@/domain/types';

const packId = 'starter-spicy';

// `id` is explicit and permanent, never derived from position — see the note in
// starter-mundane.ts. Reworded cards keep their id; retired ids are never reused.
//
// Voice: this deck names sex plainly rather than hiding it behind "closeness".
// Explicitness does not make a card Deep — an easy question about sex is Light.
const entries: { id: string; text: string; intensity: 1 | 2 | 3 }[] = [
  { id: 'q1', text: 'What outfit of mine do you wish I wore more often?', intensity: 1 },
  { id: 'q2', text: 'Describe your perfect date night — from the first spark to how you want it to end in bed.', intensity: 1 },
  { id: 'q3', text: 'What is the most attractive thing I do without realizing it?', intensity: 1 },
  { id: 'q41', text: 'What part of my body do you catch yourself staring at most?', intensity: 1 },
  { id: 'q5', text: 'What is the sexiest non-sexual thing I do?', intensity: 1 },
  { id: 'q6', text: 'What do you wear when you are hoping I notice?', intensity: 1 },
  { id: 'q7', text: 'When do you most wish we had sex more often — morning, afternoon, or night?', intensity: 1 },
  { id: 'q31', text: 'How do you most want me to initiate sex with you?', intensity: 1 },
  { id: 'q32', text: 'What makes you feel sexiest before I even touch you?', intensity: 1 },
  { id: 'q8', text: 'Where in public have you thought about kissing me?', intensity: 2 },
  { id: 'q9', text: 'What is a compliment about you in bed that you would love to hear?', intensity: 2 },
  { id: 'q10', text: 'What memory of us do you replay the most?', intensity: 2 },
  { id: 'q11', text: 'Slow and tender or urgent and breathless — what are you in the mood for lately?', intensity: 2 },
  { id: 'q12', text: 'What would you love me to whisper to you at exactly the wrong moment?', intensity: 2 },
  { id: 'q13', text: 'Where is the best place you have ever been kissed — on you, not on a map?', intensity: 2 },
  { id: 'q14', text: 'What would you like more of that you have been too polite to ask for?', intensity: 2 },
  { id: 'q15', text: 'Text or talk — how do you like being teased when we are apart?', intensity: 2 },
  { id: 'q16', text: 'What is something I have done that you still think about at inconvenient moments?', intensity: 2 },
  { id: 'q17', text: 'What do you most want from me in the minutes after sex?', intensity: 2 },
  { id: 'q18', text: 'What is a boundary of yours I should know about but have never asked?', intensity: 2 },
  { id: 'q19', text: 'If we had a hotel room and 48 hours, what is the plan?', intensity: 2 },
  { id: 'q20', text: 'What makes you feel most wanted — the words, the touch, or the way I look at you?', intensity: 2 },
  { id: 'q33', text: 'What do you think I read as your clearest sign that you want sex?', intensity: 2 },
  { id: 'q34', text: 'When you want sex, what signal do you actually give me — and do I usually notice it?', intensity: 2 },
  { id: 'q35', text: 'Where on your body have you wanted me to touch you more — and how?', intensity: 2 },
  { id: 'q36', text: 'What reliably pulls you out of the mood during sex that you have had trouble telling me?', intensity: 2 },
  { id: 'q21', text: 'What is something new you have been curious to try with me?', intensity: 3 },
  { id: 'q22', text: 'Describe, in detail, a fantasy starring the two of us.', intensity: 3 },
  { id: 'q23', text: 'What do I do in bed that drives you wild — and what exactly do you want more of?', intensity: 3 },
  { id: 'q42', text: 'If tonight were entirely ours, what would you want us to do in bed from beginning to end?', intensity: 3 },
  { id: 'q25', text: 'What is your honest answer to "how often" — and how close is it to ours?', intensity: 3 },
  { id: 'q26', text: 'What would you like me to take charge of?', intensity: 3 },
  { id: 'q27', text: 'What is something you like that you worry is strange?', intensity: 3 },
  { id: 'q28', text: 'What part of your body do you wish I paid more attention to?', intensity: 3 },
  { id: 'q29', text: 'What is a fantasy you would want to keep as only a fantasy?', intensity: 3 },
  { id: 'q30', text: 'What is the one thing you have wanted to tell me about what you like, but never have?', intensity: 3 },
  { id: 'q37', text: 'When you do not want sex, what do you wish I understood without taking it personally?', intensity: 3 },
  { id: 'q38', text: 'What makes it hardest for you to initiate sex with me?', intensity: 3 },
  { id: 'q39', text: 'Is there anything in our sex life you have gone along with more than you genuinely wanted?', intensity: 3 },
  { id: 'q40', text: 'What sexual desire is easier for you to imagine than to say out loud to me?', intensity: 3 },
];

const questions: Question[] = entries.map((e) => ({
  id: `${packId}-${e.id}`,
  packId,
  categoryId: 'spicy',
  text: e.text,
  intensity: e.intensity,
}));

export const starterSpicy: QuestionPack = {
  id: packId,
  title: 'Slow Burn',
  categoryId: 'spicy',
  description: 'Heat, from a simmer to a boil. Answer honestly.',
  price: null,
  version: 3,
  questions,
};
