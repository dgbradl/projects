import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomBar } from '@/components/BottomBar';
import { Sparkle } from '@/components/Icons';
import { InkButton } from '@/components/InkButton';
import { PaperScreen } from '@/components/PaperScreen';
import { TimelineCard } from '@/components/TimelineCard';
import { timelineKindOf } from '@/domain/exchangeMachine';
import { useAppStore } from '@/store/useAppStore';
import { colors, spacing, type } from '@/theme/tokens';

export default function TimelineScreen() {
  const exchanges = useAppStore((s) => s.exchanges);
  const categories = useAppStore((s) => s.categories);
  const partnerName = useAppStore((s) => s.settings.partnerName);
  const myId = useAppStore((s) => s.myId);
  const partnerId = useAppStore((s) => s.partnerId);
  const now = useAppStore((s) => s.now);

  const entries = useMemo(
    () =>
      exchanges
        .map((e) => ({ exchange: e, kind: timelineKindOf(e, now, myId) }))
        .sort((a, b) => b.exchange.createdAt - a.exchange.createdAt),
    [exchanges, now, myId]
  );

  return (
    <PaperScreen edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} testID="timeline-screen">
        <View style={styles.headingRow}>
          <Sparkle size={14} color="rgba(38,34,29,0.5)" />
          <Text style={[type.script, styles.heading]}>Our Timeline</Text>
          <Sparkle size={14} color="rgba(38,34,29,0.5)" />
        </View>

        {entries.length === 0 ? (
          <View style={styles.empty}>
            <Text style={[type.body, styles.emptyText]}>
              Nothing here yet. Ask {partnerName} something and it becomes part of your story.
            </Text>
            <InkButton label="Browse Questions" onPress={() => router.dismissTo('/browse')} />
          </View>
        ) : (
          entries.map(({ exchange, kind }) => (
            <TimelineCard
              key={exchange.id}
              exchange={exchange}
              kind={kind}
              category={categories.find((c) => c.id === exchange.question.categoryId)}
              partnerName={partnerName}
              myId={myId}
              partnerId={partnerId}
              onPress={() =>
                router.push({ pathname: '/exchange/[exchangeId]', params: { exchangeId: exchange.id } })
              }
            />
          ))
        )}
      </ScrollView>
      <BottomBar />
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.xl, paddingBottom: spacing.xl },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
    marginTop: spacing.sm,
  },
  heading: { color: colors.ink, textAlign: 'center' },
  empty: { gap: spacing.xl, marginTop: spacing.xxl },
  emptyText: { color: colors.inkSoft, textAlign: 'center', fontStyle: 'italic' },
});
