import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { colors, type } from '@/theme/tokens';

interface Props {
  children: React.ReactNode;
  variant?: keyof typeof type;
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  testID?: string;
}

// Heading text with a pressed-ink deboss: a faint light shadow just below the glyphs.
export function LetterpressText({ children, variant = 'title', color = colors.ink, style, numberOfLines, testID }: Props) {
  return (
    <Text
      testID={testID}
      numberOfLines={numberOfLines}
      style={[type[variant], styles.press, { color }, style]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  press: {
    textShadowColor: 'rgba(255,255,255,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 0,
  },
});
