import type { Category } from '@/domain/types';

export const categories: Category[] = [
  { id: 'relationship', label: 'Relationship', tagline: 'Build deeper connection', colorToken: 'sage', sortOrder: 1 },
  { id: 'spicy', label: 'Spicy', tagline: 'For when things get hot', colorToken: 'pink', sortOrder: 2 },
  { id: 'silly', label: 'Fun', tagline: 'Light, playful & a little silly', colorToken: 'sageLight', sortOrder: 3 },
  { id: 'intimate', label: 'Deep', tagline: 'Meaningful conversations', colorToken: 'lavender', sortOrder: 4 },
  { id: 'mundane', label: 'Everyday', tagline: 'The small stuff, savored', colorToken: 'tan', sortOrder: 5 },
  { id: 'conflict', label: 'Clearing the Air', tagline: 'Say it gently, say it true', colorToken: 'stone', sortOrder: 6 },
  { id: 'enhancing', label: 'Growing Together', tagline: 'Water the garden', colorToken: 'sageDeep', sortOrder: 7 },
];
