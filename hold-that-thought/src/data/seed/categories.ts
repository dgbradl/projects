import type { Category } from '@/domain/types';

export const categories: Category[] = [
  { id: 'mundane', label: 'Mundane', tagline: 'The small stuff, savored', colorToken: 'butter', sortOrder: 1 },
  { id: 'silly', label: 'Silly', tagline: 'No wrong answers, only weird ones', colorToken: 'mustard', sortOrder: 2 },
  { id: 'relationship', label: 'Relationship', tagline: 'The story of us', colorToken: 'dustyRose', sortOrder: 3 },
  { id: 'spicy', label: 'Spicy', tagline: 'Turn up the heat', colorToken: 'brickRose', sortOrder: 4 },
  { id: 'intimate', label: 'Intimate', tagline: 'Closer than close', colorToken: 'plum', sortOrder: 5 },
  { id: 'conflict', label: 'Clearing the Air', tagline: 'Say it gently, say it true', colorToken: 'sage', sortOrder: 6 },
  { id: 'enhancing', label: 'Growing Together', tagline: 'Water the garden', colorToken: 'teal', sortOrder: 7 },
];
