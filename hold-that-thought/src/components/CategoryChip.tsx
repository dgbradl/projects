import { StyleSheet, Text, View } from 'react-native';

import type { Category } from '@/domain/types';
import { colors, radii, spacing, type } from '@/theme/tokens';

export function categoryColor(category: Category | undefined): string {
  const token = category?.colorToken as keyof typeof colors | undefined;
  return (token && colors[token]) || colors.inkFaded;
}

export function CategoryChip({ category }: { category: Category | undefined }) {
  if (!category) return null;
  return (
    <View style={[styles.chip, { backgroundColor: categoryColor(category) }]}>
      <Text style={[type.label, styles.label]}>{category.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    borderRadius: radii.chip,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderWidth: 1.5,
    borderColor: colors.ink,
  },
  label: { color: colors.linen, fontSize: 11 },
});
