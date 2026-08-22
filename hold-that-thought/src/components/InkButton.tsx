import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii, spacing, type } from '@/theme/tokens';

interface Props {
  label: string;
  onPress: () => void;
  color?: string;
  variant?: 'solid' | 'outline';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

// Vintage print button: hard offset shadow instead of a soft native one.
export function InkButton({ label, onPress, color = colors.tealDeep, variant = 'solid', disabled, style, testID }: Props) {
  const solid = variant === 'solid';
  return (
    <View style={[styles.wrap, disabled && styles.disabled, style]}>
      <View style={[styles.shadow, { backgroundColor: colors.inkFaded }]} />
      <Pressable
        testID={testID}
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.face,
          solid ? { backgroundColor: color, borderColor: color } : { backgroundColor: colors.linen, borderColor: color },
          pressed && styles.pressed,
        ]}>
        <Text style={[type.label, styles.label, { color: solid ? colors.linen : color }]}>{label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch' },
  disabled: { opacity: 0.45 },
  shadow: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: -3,
    bottom: -3,
    borderRadius: radii.button,
  },
  face: {
    borderWidth: 2,
    borderRadius: radii.button,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  label: { textAlign: 'center' },
});
