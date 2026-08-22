import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { LetterpressText } from '@/components/LetterpressText';
import { PaperScreen } from '@/components/PaperScreen';
import { categoryColor } from '@/components/CategoryChip';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, type } from '@/theme/tokens';

// Ticket-stub perforation dots along the card edge.
function Perforation() {
  const dots = Array.from({ length: 12 }, (_, i) => i);
  return (
    <Svg width={8} height={140} viewBox="0 0 8 140" style={styles.perf}>
      {dots.map((i) => (
        <Circle key={i} cx={4} cy={6 + i * 12} r={2.5} fill={colors.paper} />
      ))}
    </Svg>
  );
}

export default function BrowseScreen() {
  const categories = useAppStore((s) => s.categories);
  const packs = useAppStore((s) => s.packs);

  return (
    <PaperScreen edges={['left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} testID="browse-screen">
        <Text style={[type.small, styles.intro]}>Pick a deck, then draw or choose a card.</Text>
        {categories.map((cat) => {
          const count = packs.filter((p) => p.categoryId === cat.id).reduce((n, p) => n + p.questions.length, 0);
          return (
            <Pressable
              key={cat.id}
              testID={`category-${cat.id}`}
              onPress={() => router.push({ pathname: '/browse/[categoryId]', params: { categoryId: cat.id } })}>
              <View style={styles.ticketWrap}>
                <View style={styles.shadow} />
                <View style={[styles.ticket, { backgroundColor: categoryColor(cat) }]}>
                  <Perforation />
                  <View style={styles.ticketBody}>
                    <LetterpressText variant="title" color={colors.linen}>
                      {cat.label}
                    </LetterpressText>
                    <Text style={[type.small, styles.tagline]}>{cat.tagline}</Text>
                    <Text style={[type.label, styles.count]}>{count} cards</Text>
                  </View>
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: spacing.xxl },
  intro: { color: colors.inkFaded, fontStyle: 'italic', textAlign: 'center' },
  ticketWrap: {},
  shadow: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: -4,
    bottom: -4,
    borderRadius: radii.card,
    backgroundColor: colors.inkFaded,
  },
  ticket: {
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: radii.card,
    overflow: 'hidden',
    minHeight: 110,
  },
  perf: { marginLeft: 6, alignSelf: 'center' },
  ticketBody: { flex: 1, padding: spacing.lg, gap: spacing.xs, justifyContent: 'center' },
  tagline: { color: colors.linen, fontStyle: 'italic' },
  count: { color: colors.linen, fontSize: 10, opacity: 0.85 },
});
