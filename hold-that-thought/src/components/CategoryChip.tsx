import { StyleSheet, Text } from 'react-native';

import type { Category } from '@/domain/types';
import { colors, type } from '@/theme/tokens';

export function categoryColor(category: Category | undefined): string {
  const token = category?.colorToken as keyof typeof colors | undefined;
  return (token && colors[token]) || colors.inkSoft;
}

// Slightly darker variant for text-on-cream legibility.
export function categoryTextColor(category: Category | undefined): string {
  switch (category?.colorToken) {
    case 'pink':
      return colors.pinkDeep;
    case 'sage':
    case 'sageLight':
      return colors.sageDeep;
    case 'lavender':
      return '#9C87AB';
    case 'tan':
      return '#B69A62';
    case 'stone':
      return '#8B937F';
    case 'sageDeep':
      return '#6F927F';
    default:
      return colors.inkSoft;
  }
}

// Category name written in the design file's script hand, e.g. a pink "Spicy".
export function CategoryChip({ category, size = 'md' }: { category: Category | undefined; size?: 'md' | 'lg' }) {
  if (!category) return null;
  return (
    <Text style={[size === 'lg' ? type.script : type.scriptSmall, styles.script, { color: categoryTextColor(category) }]}>
      {category.label}
    </Text>
  );
}

const styles = StyleSheet.create({
  script: { textAlign: 'center' },
});
