// Design tokens matching the retro 1950s design file:
// cream paper, blush pink, sage green, charcoal, soft lavender;
// bold serif questions, script accents, letter-spaced caps labels.

export const colors = {
  cream: '#F2EDE0', // app background
  card: '#F8F3E7', // card faces
  ink: '#26221D', // primary text, warm near-black
  inkSoft: '#70685C', // secondary text
  charcoal: '#211E1B', // dark screens, bottom nav, tags

  pink: '#E8A39B', // primary action, spicy
  pinkDeep: '#D9897F', // pressed/borders on pink
  sage: '#A9C2B1', // answer screens, relationship
  sageDeep: '#8FAE9C', // growing-together, accents on sage
  sageLight: '#C7D2BD', // fun/silly, revealed rows
  lavender: '#C5B6CF', // intimate/deep
  tan: '#DFC9A2', // mundane
  stone: '#BCC2B3', // conflict / clearing the air

  // legacy aliases still used by a few components
  paper: '#F2EDE0',
  paperDeep: '#E2DAC6',
  linen: '#F8F3E7',
  inkFaded: '#70685C',
  stamp: '#B4544A', // deep retro red for urgent badges
  tealDeep: '#8FAE9C',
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
  card: 24,
  chip: 999,
  button: 999, // pill buttons throughout
  nav: 28,
} as const;

export const fonts = {
  serif: 'PlayfairDisplay_700Bold', // questions & headings
  serifBlack: 'PlayfairDisplay_800ExtraBold',
  script: 'DancingScript_600SemiBold', // "Your Turn", category names
  scriptBold: 'DancingScript_700Bold',
  body: 'Lora_400Regular',
  bodyItalic: 'Lora_400Regular_Italic',
  bodyBold: 'Lora_600SemiBold',
  label: 'Oswald_500Medium', // letter-spaced caps tags
  hand: 'Caveat_400Regular', // handwritten answers
  handBold: 'Caveat_700Bold',
} as const;

export const type = {
  display: { fontFamily: fonts.serifBlack, fontSize: 30, lineHeight: 38 },
  title: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 30 },
  question: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 32 },
  script: { fontFamily: fonts.scriptBold, fontSize: 30, lineHeight: 40 },
  scriptSmall: { fontFamily: fonts.scriptBold, fontSize: 24, lineHeight: 32 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.label, fontSize: 12, letterSpacing: 1.8, textTransform: 'uppercase' as const },
  labelBig: { fontFamily: fonts.label, fontSize: 15, letterSpacing: 2, textTransform: 'uppercase' as const },
  button: { fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 22 },
  hand: { fontFamily: fonts.hand, fontSize: 22, lineHeight: 30 },
} as const;
