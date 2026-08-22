import type { Question, QuestionPack } from '@/domain/types';

const packId = 'starter-silly';

// `id` is explicit and permanent, never derived from position — see the note in
// starter-mundane.ts. Reworded cards keep their id; retired ids are never reused.
const entries: { id: string; text: string; intensity: 1 | 2 | 3 }[] = [
  { id: 'q1', text: 'If I were a sandwich, what sandwich would I be? Defend your answer.', intensity: 1 },
  { id: 'q2', text: 'What animal do I most resemble first thing in the morning?', intensity: 1 },
  { id: 'q3', text: 'You must replace one of your hands with a kitchen utensil. Which one and why?', intensity: 1 },
  { id: 'q4', text: 'What would the title of our reality show be?', intensity: 1 },
  { id: 'q5', text: 'Which of us would survive longer in a zombie movie, and how does the other one go?', intensity: 1 },
  { id: 'q6', text: 'What is the dumbest hill you are willing to die on?', intensity: 1 },
  { id: 'q7', text: 'If we robbed a bank, what would your job be in the heist?', intensity: 1 },
  { id: 'q8', text: 'What smell do you weirdly love that you would never admit at a dinner party?', intensity: 1 },
  { id: 'q9', text: 'What would I be famous for in a parallel universe?', intensity: 1 },
  { id: 'q10', text: 'Invent a holiday for the two of us. What are its rituals?', intensity: 1 },
  { id: 'q11', text: 'Which cartoon villain do you find a little bit relatable?', intensity: 1 },
  { id: 'q41', text: 'If our relationship had a warning label, what would it say?', intensity: 1 },
  { id: 'q13', text: 'You get one superpower but it must be mildly useless. What is it?', intensity: 1 },
  { id: 'q14', text: 'What would my villain origin story be?', intensity: 1 },
  { id: 'q15', text: 'Which household appliance would betray us first?', intensity: 1 },
  { id: 'q16', text: 'If we had to enter a talent show tomorrow, what is our act?', intensity: 1 },
  { id: 'q42', text: 'If we were secretly spies, what completely ordinary mistake would expose us?', intensity: 1 },
  { id: 'q18', text: 'Describe me as a weather forecast.', intensity: 1 },
  { id: 'q19', text: 'What is a completely fake fact you could convince me of in under a minute?', intensity: 1 },
  { id: 'q43', text: 'What would a gossip headline about us say this week?', intensity: 1 },
  { id: 'q31', text: 'What is the most "us" way we could get banned from a public place?', intensity: 1 },
  { id: 'q32', text: 'Which one of my habits would make the least impressive world record?', intensity: 1 },
  { id: 'q21', text: 'If the way you ask for love were a food order, what would you keep ordering from me?', intensity: 2 },
  { id: 'q22', text: 'What is the most unhinged thing in your search history that you can defend?', intensity: 2 },
  { id: 'q23', text: 'What food would you give up sex for, for one year?', intensity: 2 },
  { id: 'q44', text: 'What is the pettiest grudge you have ever held, and was it worth it?', intensity: 2 },
  { id: 'q25', text: 'If our relationship were a board game, what are the rules and how does someone win?', intensity: 2 },
  { id: 'q26', text: 'Which of my habits deserves a museum plaque, and what would the plaque say?', intensity: 2 },
  { id: 'q27', text: 'If you had to get a tattoo of something about me, what and where?', intensity: 2 },
  { id: 'q33', text: 'What is something you have pretended to understand because it was too late to ask me?', intensity: 2 },
  { id: 'q34', text: 'What couple cliché are we dangerously close to becoming?', intensity: 2 },
  { id: 'q35', text: 'Which ridiculous thing about you do you think I secretly find adorable?', intensity: 2 },
  { id: 'q36', text: 'Which ridiculous thing about me do you secretly find adorable?', intensity: 2 },
  { id: 'q28', text: 'What is a compliment you have never given me because it sounds too stupid out loud?', intensity: 3 },
  { id: 'q29', text: 'What is the most embarrassing thing you have done because you liked me?', intensity: 3 },
  { id: 'q30', text: 'What do you do when you are alone that you would be mortified for me to walk in on?', intensity: 3 },
  { id: 'q37', text: 'What do you pretend to like because I like it, and how convincing have you been?', intensity: 3 },
  { id: 'q38', text: 'What is a joke I make that you laugh at mostly because you love me?', intensity: 3 },
  { id: 'q39', text: 'What deeply uncool thing do you wish we did together more often?', intensity: 3 },
  { id: 'q40', text: 'What is something sincere you want to tell me that would be easier to say in a ridiculous voice?', intensity: 3 },
];

const questions: Question[] = entries.map((e) => ({
  id: `${packId}-${e.id}`,
  packId,
  categoryId: 'silly',
  text: e.text,
  intensity: e.intensity,
}));

export const starterSilly: QuestionPack = {
  id: packId,
  title: 'Banana Peel',
  categoryId: 'silly',
  description: 'Ridiculous questions with revealing answers.',
  price: null,
  version: 3,
  questions,
};
