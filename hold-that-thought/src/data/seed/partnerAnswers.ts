import type { CategoryId } from '@/domain/types';

// Canned answer banks for the mock partner, keyed by category, with a generic
// fallback. Written in a consistent voice so "Alex" feels like one person.

export const partnerAnswerBanks: Record<CategoryId, string[]> = {
  mundane: [
    'Honestly? Cereal. Standing up. No regrets.',
    'I have been putting off returning that package for 11 days now. It stares at me.',
    'The good part was the coffee. The whole day was the coffee.',
    'I kind of like folding laundry, but only if there is a show on. Do not tell anyone.',
    'Mostly shower arguments I will never actually have, and I always win.',
  ],
  silly: [
    'A grilled cheese. Comforting, a little greasy, better with tomato soup (you are the soup).',
    'You are 100% a raccoon before 9am and I say that with love.',
    'Spatula hand. Infinite pancakes. I stand by it.',
    'Our show would be called "Two Idiots, One Blanket".',
    'I would be the getaway driver. You would apologize to the teller.',
  ],
  relationship: [
    'The time you waited outside in the rain because I was late and you just... smiled anyway.',
    'When you touch my shoulder when you walk past me. It undoes me a little every time.',
    'Sunday pancakes. If we ever lose Sunday pancakes, we riot.',
    'I thought: oh no. And then: oh good. In that order.',
    'I want us to take that trip we keep talking about. Even the budget version.',
  ],
  spicy: [
    'That green thing. You know the one. Wear it more.',
    'Dinner somewhere dim, your hand on my knee under the table, and leaving early.',
    'The way you laugh low when it is just us. That is the most attractive thing, easily.',
    'I think about that one weekend more often than I will ever admit at dinner parties.',
    'New rule for tonight: no rules. Ask me again later.',
  ],
  intimate: [
    'I feel safest when it is late and you are half asleep and you still reach for me.',
    'I worry sometimes that I am hard to love when I go quiet. Thank you for staying near.',
    'It was about my dad, mostly. It usually is.',
    'I need you to sit with me and not fix it. Just sit. That is the whole ask.',
    'Home is wherever your coat is thrown over the chair, honestly.',
  ],
  conflict: [
    'When we argue I need about ten minutes of space first — then I can actually hear you.',
    'I think our dishes argument is not about dishes. I think it is about feeling seen.',
    'I have been avoiding bringing up the holidays. It feels heavy, but I want to talk about it.',
    'You could just ask me "are you okay" twice. I never say it the first time. I am working on it.',
    'I was wrong about the thing with the car. I knew it about five minutes in.',
  ],
  enhancing: [
    'Walks after dinner. Fifteen minutes. Future us is already grateful.',
    'Cheer for me loudly and privately. Big words, small audience.',
    'You could take the pharmacy run off my plate this week, that one is drowning me.',
    'I want us to learn to make real bread. Flour everywhere. Total mess. Worth it.',
    'More ceremony for Friday nights. Candles for no reason. That kind of thing.',
  ],
};

export const genericPartnerAnswers: string[] = [
  'Okay, I thought about this way longer than I expected to.',
  'I have an answer, but you have to promise not to bring it up at dinner with your mother.',
  'Short version: yes. Long version: yes, and I have feelings about it.',
  'I wrote three answers and deleted them. This is the honest one.',
  'You always ask the ones that make me stare at the ceiling for a while.',
];

export function pickPartnerAnswer(categoryId: CategoryId, seed: number): string {
  const bank = partnerAnswerBanks[categoryId] ?? genericPartnerAnswers;
  const pool = [...bank, ...genericPartnerAnswers];
  return pool[Math.abs(seed) % pool.length];
}
