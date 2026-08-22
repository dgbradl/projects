import type { Question, QuestionPack } from '@/domain/types';

const packId = 'starter-conflict';

// `id` is explicit and permanent, never derived from position — see the note in
// starter-mundane.ts. Reworded cards keep their id; retired ids are never reused.
const entries: { id: string; text: string; intensity: 1 | 2 | 3 }[] = [
  { id: 'q1', text: 'When we argue, what do you actually need in that moment — space, or closeness?', intensity: 1 },
  { id: 'q2', text: 'What would a "good fight" between us look like?', intensity: 1 },
  { id: 'q3', text: 'What is one thing we could agree on right now to make the next hard conversation gentler?', intensity: 1 },
  { id: 'q4', text: 'What is your first physical sign that you are getting upset — and can I learn to spot it?', intensity: 1 },
  { id: 'q5', text: 'When you are upset, how can I tell whether you want help, comfort, or space?', intensity: 1 },
  { id: 'q6', text: 'How long do you actually need before you can talk again?', intensity: 1 },
  { id: 'q31', text: 'What helps you remember that we are on the same side when we disagree?', intensity: 1 },
  { id: 'q32', text: 'What is one sentence that helps you stay in a hard conversation?', intensity: 1 },
  { id: 'q7', text: 'What is one small resentment we should clear up before it grows?', intensity: 2 },
  { id: 'q8', text: 'What do I do in disagreements that makes it harder for you to hear me?', intensity: 2 },
  { id: 'q9', text: 'What did your family teach you about arguing that you want to keep — or unlearn?', intensity: 2 },
  { id: 'q41', text: 'What apology from me do you wish had come without you needing to ask for it?', intensity: 2 },
  { id: 'q11', text: 'How can I make it easier for you to tell me when I have hurt you?', intensity: 2 },
  { id: 'q12', text: 'What is something you were wrong about in a past fight but never said so?', intensity: 2 },
  { id: 'q13', text: 'What phrase of mine shuts you down instantly?', intensity: 2 },
  { id: 'q14', text: 'What is a criticism of me that you think is fair?', intensity: 2 },
  { id: 'q15', text: 'What is a criticism of you from me that you think is unfair?', intensity: 2 },
  { id: 'q16', text: 'When we are not speaking, what are you hoping I will do?', intensity: 2 },
  { id: 'q17', text: 'What household imbalance bothers you more than you let on?', intensity: 2 },
  { id: 'q18', text: 'What is something my family does that quietly bothers you?', intensity: 2 },
  { id: 'q19', text: 'What do you need to hear from me to consider something actually resolved?', intensity: 2 },
  { id: 'q20', text: 'What would help you believe me the next time I say I am sorry?', intensity: 2 },
  { id: 'q33', text: 'What topic makes you brace yourself before you bring it up with me?', intensity: 2 },
  { id: 'q34', text: 'What do you think I misunderstand most often about your intentions?', intensity: 2 },
  { id: 'q35', text: 'What do you think I would say makes me shut down during conflict?', intensity: 2 },
  { id: 'q36', text: 'What actually makes you shut down during conflict?', intensity: 2 },
  { id: 'q21', text: 'What is something you have been avoiding bringing up, and what makes it hard?', intensity: 3 },
  { id: 'q22', text: 'What recurring argument of ours is really about something else? What?', intensity: 3 },
  { id: 'q23', text: 'When we disagree about money, what is the fear underneath it for you?', intensity: 3 },
  { id: 'q24', text: 'What do you do when you are angry that you are not proud of?', intensity: 3 },
  { id: 'q25', text: 'Where do you think I take you for granted?', intensity: 3 },
  { id: 'q26', text: 'What do you wish I would stop apologising for and just change?', intensity: 3 },
  { id: 'q27', text: 'What is a fight we have never had but probably should?', intensity: 3 },
  { id: 'q28', text: 'What is a boundary you have set that I keep stepping over?', intensity: 3 },
  { id: 'q29', text: 'When have you pretended to be fine with something for my sake?', intensity: 3 },
  { id: 'q30', text: 'What is the thing you say in your head during arguments but never out loud?', intensity: 3 },
  { id: 'q37', text: 'What are you afraid I will make this conversation about if you tell me the whole truth?', intensity: 3 },
  { id: 'q38', text: 'What do I only seem willing to hear after we have already had a fight about it?', intensity: 3 },
  { id: 'q39', text: 'What have you stopped bringing up because you no longer believe the conversation will help?', intensity: 3 },
  { id: 'q40', text: 'What would accountability from me look like if it could not include an explanation?', intensity: 3 },
];

const questions: Question[] = entries.map((e) => ({
  id: `${packId}-${e.id}`,
  packId,
  categoryId: 'conflict',
  text: e.text,
  intensity: e.intensity,
}));

export const starterConflict: QuestionPack = {
  id: packId,
  title: 'Clearing the Air',
  categoryId: 'conflict',
  description: 'For saying the hard things gently — and hearing them.',
  price: null,
  version: 3,
  questions,
};
