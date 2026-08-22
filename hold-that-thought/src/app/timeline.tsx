import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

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
  const now = useAppStore((s) => s.now);

  const entries = useMemo(
    () =>
      exchanges
        .map((e) => ({ exchange: e, kind: timelineKindOf(e, now) }))
        .sort((a, b) => b.exchange.createdAt - a.exchange.createdAt),
    [exchanges, now]
  );

  return (
    <PaperScreen edges={['left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} testID="timeline-screen">
        {entries.length === 0 ? (
          <View style={styles.empty}>
            <Text style={[type.body, styles.emptyText]}>
              Nothing here yet. Draw a card and ask {partnerName} something.
            </Text>
            <InkButton label="Draw a card" onPress={() => router.dismissTo('/')} />
          </View>
        ) : (
          entries.map(({ exchange, kind }) => (
            <TimelineCard
              key={exchange.id}
              exchange={exchange}
              kind={kind}
              category={categories.find((c) => c.id === exchange.question.categoryId)}
              partnerName={partnerName}
              onPress={() =>
                router.push({ pathname: '/exchange/[exchangeId]', params: { exchangeId: exchange.id } })
              }
            />
          ))
        )}
      </ScrollView>
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.xl, paddingBottom: spacing.xxl },
  empty: { gap: spacing.xl, marginTop: spacing.xxl },
  emptyText: { color: colors.inkFaded, textAlign: 'center', fontStyle: 'italic' },
});
