import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii, spacing, type } from '@/theme/tokens';

interface Props {
  label: string;
  onPress: () => void;
  color?: string; // pill fill (solid) or border/text (outline)
  textColor?: string;
  variant?: 'solid' | 'outline';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

// Rounded pill button from the design file, with a soft paper drop shadow.
export function InkButton({ label, onPress, color = colors.pink, textColor, variant = 'solid', disabled, style, testID }: Props) {
  const solid = variant === 'solid';
  const labelColor = textColor ?? (solid ? colors.ink : color);
  return (
    <View style={[styles.wrap, disabled && styles.disabled, style]}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.face,
          solid ? { backgroundColor: color } : { backgroundColor: 'transparent', borderWidth: 2, borderColor: color },
          pressed && styles.pressed,
        ]}>
        <Text style={[type.button, styles.label, { color: labelColor }]}>{label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch' },
  disabled: { opacity: 0.45 },
  face: {
    borderRadius: radii.button,
    paddingVertical: 14,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    shadowColor: colors.ink,
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  pressed: { transform: [{ translateY: 2 }], shadowOpacity: 0.08 },
  label: { textAlign: 'center' },
});
