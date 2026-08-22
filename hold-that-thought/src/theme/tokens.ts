// Design tokens for the 1950s rustic-pastel look.
// Everything sits on aged paper; ink is warm brown, never pure black.

export const colors = {
  paper: '#EFE6D0', // aged cream — app background
  paperDeep: '#E3D5B8', // darker paper: card backs, insets
  linen: '#F7F1E3', // card faces
  ink: '#3B3128', // primary text
  inkFaded: '#6E5F51', // secondary text, hard shadows
  stamp: '#A33B2E', // rubber-stamp red: seals, badges
  tealDeep: '#4F7A6E', // primary action color

  // category accents
  dustyRose: '#D89A93', // relationship
  brickRose: '#B25F54', // spicy
  teal: '#7FA99B', // enhancing
  mustard: '#D9A441', // silly
  butter: '#E8C97E', // mundane
  sage: '#A8B08C', // conflict
  plum: '#9A7186', // intimate
} as const;

export type ColorToken = keyof typeof colors;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  card: 14,
  chip: 999,
  button: 10,
} as const;

export const fonts = {
  display: 'AlfaSlabOne_400Regular',
  body: 'Lora_400Regular',
  bodyItalic: 'Lora_400Regular_Italic',
  bodyBold: 'Lora_700Bold',
  label: 'Oswald_500Medium',
  hand: 'Caveat_400Regular',
  handBold: 'Caveat_700Bold',
} as const;

export const type = {
  display: { fontFamily: fonts.display, fontSize: 28, lineHeight: 36 },
  title: { fontFamily: fonts.display, fontSize: 20, lineHeight: 28 },
  question: { fontFamily: fonts.body, fontSize: 20, lineHeight: 30 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.label, fontSize: 13, letterSpacing: 1.5, textTransform: 'uppercase' as const },
  labelBig: { fontFamily: fonts.label, fontSize: 16, letterSpacing: 2, textTransform: 'uppercase' as const },
  hand: { fontFamily: fonts.hand, fontSize: 22, lineHeight: 30 },
} as const;
