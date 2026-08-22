import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomBar } from '@/components/BottomBar';
import { CategoryIcon, Dice, Sparkle } from '@/components/Icons';
import { categoryColor } from '@/components/CategoryChip';
import { PaperScreen } from '@/components/PaperScreen';
import { cardsIn, drawable, type Card } from '@/domain/cards';
import type { CategoryId } from '@/domain/types';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, type } from '@/theme/tokens';

function drawOne(cards: Card[]): Card | null {
  if (cards.length === 0) return null;
  return cards[Math.floor(Math.random() * cards.length)];
}

export default function BrowseScreen() {
  const categories = useAppStore((s) => s.categories);
  const allCards = useAppStore((s) => s.cards);
  const grenadesEnabled = useAppStore((s) => s.settings.grenadesEnabled);
  const cards = drawable(allCards, grenadesEnabled);
  const [filter, setFilter] = useState<CategoryId | 'all'>('all');

  const shown = filter === 'all' ? categories : categories.filter((c) => c.id === filter);

  // Draws from what the deck may deal: never half a pair, never an unasked-for
  // grenade.
  function surpriseMe() {
    const card = drawOne(cards);
    if (card) router.push({ pathname: '/ask', params: { questionId: card.id } });
  }

  return (
    <PaperScreen edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} testID="browse-screen">
        <View style={styles.headingRow}>
          <Sparkle size={14} color="rgba(38,34,29,0.5)" />
          <Text style={[type.script, styles.heading]}>Browse Questions</Text>
          <Sparkle size={14} color="rgba(38,34,29,0.5)" />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Pressable onPress={() => setFilter('all')} testID="filter-all">
            <View style={[styles.chip, filter === 'all' && styles.chipActive]}>
              <Text style={[styles.chipText, filter === 'all' && styles.chipTextActive]}>All</Text>
            </View>
          </Pressable>
          {categories.map((c) => (
            <Pressable key={c.id} onPress={() => setFilter(filter === c.id ? 'all' : c.id)} testID={`filter-${c.id}`}>
              <View style={[styles.chip, filter === c.id && styles.chipActive]}>
                <Text style={[styles.chipText, filter === c.id && styles.chipTextActive]}>{c.label}</Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.rows}>
          {shown.map((cat) => {
            const count = cardsIn(cards, cat.id).length;
            return (
              <Pressable
                key={cat.id}
                testID={`category-${cat.id}`}
                onPress={() => router.push({ pathname: '/browse/[categoryId]', params: { categoryId: cat.id } })}>
                <View style={[styles.catRow, { backgroundColor: categoryColor(cat) }]}>
                  <View style={styles.catText}>
                    <Text style={[type.title, styles.catTitle]}>{cat.label}</Text>
                    <Text style={[type.small, styles.catTagline]}>{cat.tagline}</Text>
                    <Text style={[type.label, styles.catCount]}>{count} questions</Text>
                  </View>
                  <View style={styles.iconCircle}>
                    <CategoryIcon categoryId={cat.id} size={24} color={colors.ink} />
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>

        <Pressable onPress={surpriseMe} testID="surprise-me">
          <View style={styles.surprise}>
            <Text style={[type.button, styles.surpriseText]}>Surprise Me</Text>
            <Dice size={20} />
          </View>
        </Pressable>
      </ScrollView>
      <BottomBar />
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: spacing.xl },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md, marginTop: spacing.sm },
  heading: { color: colors.ink, textAlign: 'center' },
  chips: { gap: spacing.sm, paddingVertical: spacing.xs },
  chip: {
    borderRadius: radii.chip,
    paddingHorizontal: spacing.lg,
    paddingVertical: 7,
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: 'rgba(38,34,29,0.25)',
  },
  chipActive: { backgroundColor: colors.charcoal, borderColor: colors.charcoal },
  chipText: { fontFamily: 'Lora_400Regular', fontSize: 13, color: colors.ink },
  chipTextActive: { color: colors.card },
  rows: { gap: spacing.lg },
  catRow: {
    borderRadius: radii.card,
    padding: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: colors.ink,
    shadowOpacity: 0.15,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  catText: { flex: 1, gap: 2 },
  catTitle: { color: colors.ink, fontSize: 20 },
  catTagline: { color: colors.ink, opacity: 0.75 },
  catCount: { color: colors.ink, opacity: 0.6, fontSize: 10, marginTop: spacing.xs },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(248,243,231,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  surprise: {
    backgroundColor: colors.charcoal,
    borderRadius: radii.button,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  surpriseText: { color: colors.card },
});
