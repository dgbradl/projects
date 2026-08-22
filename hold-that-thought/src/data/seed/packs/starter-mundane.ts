import type { Question, QuestionPack } from '@/domain/types';

// Each starter pack file is shaped exactly like a future purchasable pack
// document — adding a pack is always "add one of these".
const packId = 'starter-mundane';

// Ordered lightest-first: intensity 1 is easy to answer over breakfast,
// 3 asks something of you even though the subject is ordinary.
//
// `id` is explicit and permanent, never derived from position. Exchanges store
// question.questionId, so a card's id must survive re-ordering and re-wording:
//   - reworded card  → keeps its id (same question, better words)
//   - retired card   → its id is never reused; the replacement gets a fresh one
//     from the q41+ range, so an old exchange resolves to nothing rather than
//     to a different question. The text is snapshotted on the exchange anyway.
//   - added card     → q31+
const entries: { id: string; text: string; intensity: 1 | 2 | 3 }[] = [
  { id: 'q41', text: 'What part of your day would you tell me about if you knew I would be genuinely interested?', intensity: 1 },
  { id: 'q2', text: 'What tiny errand have you been putting off for weeks?', intensity: 1 },
  { id: 'q3', text: 'What was the best part of your most boring day recently?', intensity: 1 },
  { id: 'q4', text: 'Which household chore do you secretly not mind doing?', intensity: 1 },
  { id: 'q42', text: 'What small comfort have you been reaching for a lot lately?', intensity: 1 },
  { id: 'q6', text: 'What was the last thing that made you laugh out loud when you were alone?', intensity: 1 },
  { id: 'q7', text: 'If our kitchen could talk, what would it complain about?', intensity: 1 },
  { id: 'q8', text: 'What song has been stuck in your head lately?', intensity: 1 },
  { id: 'q9', text: 'What is your current small luxury — the little thing that feels fancy?', intensity: 1 },
  { id: 'q10', text: 'What did you almost buy this week but didn’t?', intensity: 1 },
  { id: 'q11', text: 'Which room in our home feels most like you?', intensity: 1 },
  { id: 'q12', text: 'What is the first thing you need when you get home, before anything else?', intensity: 1 },
  { id: 'q13', text: 'Which of our regular takeaway orders would you quietly like to retire?', intensity: 1 },
  { id: 'q14', text: 'What is the pettiest thing that ruined your mood this week?', intensity: 1 },
  { id: 'q15', text: 'What noise do I make that you could identify from three rooms away?', intensity: 1 },
  { id: 'q16', text: 'What is something in our house you would throw out tomorrow if I let you?', intensity: 1 },
  { id: 'q43', text: 'What question did you search for recently instead of asking another person?', intensity: 1 },
  { id: 'q18', text: 'If today had a title, what would it be?', intensity: 1 },
  { id: 'q19', text: 'What is the last small kindness a stranger did for you?', intensity: 1 },
  { id: 'q31', text: 'What tiny thing could I do tomorrow that would make your day easier?', intensity: 1 },
  { id: 'q32', text: 'What ordinary part of our life feels surprisingly precious to you?', intensity: 1 },
  { id: 'q20', text: 'Where does your mind go when no one needs anything from you?', intensity: 2 },
  { id: 'q21', text: 'What time do you secretly wish we went to bed?', intensity: 2 },
  { id: 'q22', text: 'What harmless thing on your phone would you be embarrassed to explain to me?', intensity: 2 },
  { id: 'q23', text: 'What did you spend the most time thinking about today?', intensity: 2 },
  { id: 'q24', text: 'What part of your morning is actually yours?', intensity: 2 },
  { id: 'q25', text: 'When during the day do you most wish I were there?', intensity: 2 },
  { id: 'q26', text: 'What is a chore you do that you do not think I notice?', intensity: 2 },
  { id: 'q27', text: 'What ordinary moment from this week would you keep forever if you had to pick one?', intensity: 2 },
  { id: 'q33', text: 'What recurring expense do you wish we talked about more openly?', intensity: 2 },
  { id: 'q34', text: 'What small decision are you tired of being the one to make?', intensity: 2 },
  { id: 'q35', text: 'What do you think I find hardest about an ordinary weekday?', intensity: 2 },
  { id: 'q36', text: 'What is actually the hardest part of an ordinary weekday for you?', intensity: 2 },
  { id: 'q28', text: 'What part of your day do you get through rather than live?', intensity: 3 },
  { id: 'q29', text: 'What routine of ours do you rely on more than you have ever said?', intensity: 3 },
  { id: 'q30', text: 'On an average Tuesday, how happy are you — honestly?', intensity: 3 },
  { id: 'q37', text: 'What invisible work do you do for us that you are tired of carrying alone?', intensity: 3 },
  { id: 'q38', text: 'What part of our routine leaves you feeling least considered?', intensity: 3 },
  { id: 'q39', text: 'What have you stopped asking me to help with because asking felt harder than doing it yourself?', intensity: 3 },
  { id: 'q40', text: 'What does your life need right now that our current schedule does not make room for?', intensity: 3 },
];

const questions: Question[] = entries.map((e) => ({
  id: `${packId}-${e.id}`,
  packId,
  categoryId: 'mundane',
  text: e.text,
  intensity: e.intensity,
}));

export const starterMundane: QuestionPack = {
  id: packId,
  title: 'Daily Bread',
  categoryId: 'mundane',
  description: 'The little everyday questions you forget to ask.',
  price: null,
  version: 3,
  questions,
};
