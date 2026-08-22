import { Redirect, Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CountdownTimer } from '@/components/CountdownTimer';
import { Lock, Sparkle } from '@/components/Icons';
import { InkButton } from '@/components/InkButton';
import { PaperScreen } from '@/components/PaperScreen';
import { hasAnswered, statusOf } from '@/domain/exchangeMachine';
import { ME } from '@/domain/types';
import { getRepos, useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, type } from '@/theme/tokens';

export default function ExchangeHubScreen() {
  const { exchangeId } = useLocalSearchParams<{ exchangeId: string }>();
  const exchange = useAppStore((s) => s.exchanges.find((e) => e.id === exchangeId));
  const partnerName = useAppStore((s) => s.settings.partnerName);
  const now = useAppStore((s) => s.now);
  const [stage, setStage] = useState<'unseen' | 'thinking' | 'done'>('done');

  const status = exchange ? statusOf(exchange, now) : null;

  // staged "Alex is thinking…" copy while waiting on the mock partner
  useEffect(() => {
    if (!exchange || status !== 'one_answered') return;
    let alive = true;
    const poll = async () => {
      const s = await getRepos().partner.partnerStage(exchange.id);
      if (alive) setStage(s);
    };
    void poll();
    const t = setInterval(() => void poll(), 3000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [exchange, status]);

  if (!exchange) {
    return (
      <PaperScreen edges={['left', 'right']} tone="charcoal" style={styles.center}>
        <Text style={[type.body, { color: colors.card }]}>This exchange has wandered off.</Text>
      </PaperScreen>
    );
  }

  if (status !== 'revealed' && !hasAnswered(exchange, ME)) {
    return <Redirect href={{ pathname: '/exchange/[exchangeId]/answer', params: { exchangeId: exchange.id } }} />;
  }

  if (status === 'revealed' || status === 'revealable' || (status === 'locked' && exchange.revealPolicy.mode === 'simultaneous')) {
    return <Redirect href={{ pathname: '/exchange/[exchangeId]/reveal', params: { exchangeId: exchange.id } }} />;
  }

  const scheduled = status === 'locked' && exchange.revealPolicy.mode === 'scheduled';

  return (
    <PaperScreen edges={['left', 'right', 'bottom']} tone="charcoal">
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: colors.charcoal },
          headerTintColor: colors.card,
          title: '',
        }}
      />
      <View style={styles.container} testID="exchange-hub">
        <View style={styles.headingRow}>
          <Sparkle size={13} color="rgba(248,243,231,0.7)" />
          <Text style={[type.script, styles.heading]}>In Progress</Text>
          <Sparkle size={13} color="rgba(248,243,231,0.7)" />
        </View>

        <View style={styles.cardWrap}>
          <View style={styles.cardSheet} />
          <View style={styles.card} testID={scheduled ? 'sealed-state' : 'waiting-state'}>
            <Lock size={54} color={colors.charcoal} />
            {scheduled && exchange.revealPolicy.mode === 'scheduled' ? (
              <>
                <Text style={[type.labelBig, styles.cardTitle]}>Sealed for now</Text>
                <Text style={[type.small, styles.cardCopy]}>Both answers are in. Opens in</Text>
                <CountdownTimer until={exchange.revealPolicy.revealAt} />
              </>
            ) : (
              <>
                <Text style={[type.labelBig, styles.cardTitle]}>Waiting on{'\n'}your partner</Text>
                <Text style={[type.small, styles.cardCopy]}>
                  {stage === 'unseen'
                    ? `${partnerName} hasn’t seen it yet. We’ll reveal your answers when you’re both done.`
                    : `${partnerName} is thinking… We’ll reveal your answers when you’re both done.`}
                </Text>
              </>
            )}
          </View>
        </View>

        <Text style={[type.body, styles.question]} numberOfLines={2}>
          “{exchange.question.text}”
        </Text>

        <InkButton label="See Other Questions" color={colors.sage} onPress={() => router.dismissTo('/')} />
      </View>
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.xl, gap: spacing.xl, justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  heading: { color: colors.card, textAlign: 'center' },
  cardWrap: { marginHorizontal: spacing.md },
  cardSheet: {
    position: 'absolute',
    top: 6,
    left: 8,
    right: -6,
    bottom: -6,
    borderRadius: radii.card,
    backgroundColor: 'rgba(248,243,231,0.25)',
    transform: [{ rotate: '2deg' }],
  },
  card: {
    backgroundColor: colors.pink,
    borderRadius: radii.card,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.lg,
    minHeight: 280,
    justifyContent: 'center',
  },
  cardTitle: { color: colors.charcoal, textAlign: 'center' },
  cardCopy: { color: colors.charcoal, textAlign: 'center', opacity: 0.85 },
  question: { color: 'rgba(248,243,231,0.75)', textAlign: 'center', fontStyle: 'italic' },
});
