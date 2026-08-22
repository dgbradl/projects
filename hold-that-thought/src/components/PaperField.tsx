import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { colors, radii, spacing, type } from '@/theme/tokens';

// Ruled-letter-paper text input; the hand variant writes in Caveat, like ink.
export function PaperField({ hand, style, ...props }: TextInputProps & { hand?: boolean }) {
  return (
    <TextInput
      placeholderTextColor={colors.inkFaded}
      {...props}
      style={[styles.field, hand ? type.hand : type.body, style]}
    />
  );
}

const styles = StyleSheet.create({
  field: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.paperDeep,
    borderRadius: radii.card - 6,
    padding: spacing.lg,
    color: colors.ink,
    textAlignVertical: 'top',
  },
});
