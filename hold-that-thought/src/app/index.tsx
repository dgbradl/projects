import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CardFan } from '@/components/CardFan';
import { InkButton } from '@/components/InkButton';
import { LetterpressText } from '@/components/LetterpressText';
import { PaperScreen } from '@/components/PaperScreen';
import { timelineKindOf } from '@/domain/exchangeMachine';
import type { TimelineKind } from '@/domain/types';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, type } from '@/theme/tokens';

const attentionCopy: Record<TimelineKind, string> = {
  awaiting_you: 'needs your answer',
  awaiting_partner: 'waiting on them',
  locked: 'sealed',
  ready: 'ready to open!',
  revealed: '',
};

export default function HomeScreen() {
  const exchanges = useAppStore((s) => s.exchanges);
  const packs = useAppStore((s) => s.packs);
  const partnerName = useAppStore((s) => s.settings.partnerName);
  const now = useAppStore((s) => s.now);
  const [shuffleSignal, setShuffleSignal] = useState(0);

  const attention = useMemo(
    () =>
      exchanges
        .map((e) => ({ exchange: e, kind: timelineKindOf(e, now) }))
        .filter((t) => t.kind !== 'revealed')
        .sort((a, b) => b.exchange.createdAt - a.exchange.createdAt),
    [exchanges, now]
  );

  function drawRandom() {
    const all = packs.flatMap((p) => p.questions);
    if (all.length === 0) return;
    const q = all[Math.floor(Math.random() * all.length)];
    router.push({ pathname: '/ask', params: { questionId: q.id, drawn: '1' } });
  }

  return (
    <PaperScreen>
      <ScrollView contentContainerStyle={styles.scroll} testID="home-screen">
        <View style={styles.header}>
          <LetterpressText variant="display" style={styles.title}>
            Hold That Thought
          </LetterpressText>
          <Text style={[type.small, styles.subtitle]}>a question between you &amp; {partnerName}</Text>
        </View>

        <CardFan onDraw={drawRandom} shuffleSignal={shuffleSignal} />

        <View style={styles.actions}>
          <InkButton label="Draw a card" onPress={drawRandom} testID="draw-button" />
          <View style={styles.row}>
            <InkButton
              label="Shuffle"
              variant="outline"
              onPress={() => setShuffleSignal((n) => n + 1)}
              style={styles.half}
              testID="shuffle-button"
            />
            <InkButton
              label="Ask your own"
              variant="outline"
              onPress={() => router.push('/ask')}
              style={styles.half}
              testID="ask-own-button"
            />
          </View>
          <View style={styles.row}>
            <InkButton
              label="The decks"
              variant="outline"
              color={colors.plum}
              onPress={() => router.push('/browse')}
              style={styles.half}
              testID="browse-button"
            />
            <InkButton
              label="Timeline"
              variant="outline"
              color={colors.plum}
              onPress={() => router.push('/timeline')}
              style={styles.half}
              testID="timeline-button"
            />
          </View>
        </View>

        {attention.length > 0 ? (
          <View style={styles.attention}>
            <Text style={[type.label, styles.attentionTitle]}>Between you two</Text>
            {attention.map(({ exchange, kind }) => (
              <Pressable
                key={exchange.id}
                testID={`attention-${exchange.id}`}
                onPress={() => router.push({ pathname: '/exchange/[exchangeId]', params: { exchangeId: exchange.id } })}
                style={styles.attentionRow}>
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: kind === 'ready' ? colors.tealDeep : kind === 'awaiting_you' ? colors.stamp : colors.paperDeep },
                  ]}
                />
                <Text numberOfLines={1} style={[type.body, styles.attentionText]}>
                  {exchange.question.text}
                </Text>
                <Text style={[type.label, styles.attentionKind]}>{attentionCopy[kind]}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <Pressable onPress={() => router.push('/settings')} testID="settings-link">
          <Text style={[type.label, styles.settings]}>Settings</Text>
        </Pressable>
      </ScrollView>
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.xl, gap: spacing.xl, paddingBottom: spacing.xxl },
  header: { alignItems: 'center', gap: spacing.xs, marginTop: spacing.lg },
  title: { textAlign: 'center' },
  subtitle: { color: colors.inkFaded, fontStyle: 'italic' },
  actions: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  attention: {
    backgroundColor: colors.linen,
    borderWidth: 2,
    borderColor: colors.paperDeep,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  attentionTitle: { color: colors.inkFaded },
  attentionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  badge: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: colors.ink },
  attentionText: { flex: 1, color: colors.ink },
  attentionKind: { color: colors.inkFaded, fontSize: 10 },
  settings: { color: colors.inkFaded, textAlign: 'center' },
});
