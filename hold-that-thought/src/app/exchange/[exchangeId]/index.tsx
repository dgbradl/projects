import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CountdownTimer } from '@/components/CountdownTimer';
import { InkButton } from '@/components/InkButton';
import { LetterpressText } from '@/components/LetterpressText';
import { PaperScreen } from '@/components/PaperScreen';
import { PlayingCard, QuestionText } from '@/components/PlayingCard';
import { hasAnswered, statusOf } from '@/domain/exchangeMachine';
import { ME } from '@/domain/types';
import { getRepos, useAppStore } from '@/store/useAppStore';
import { colors, spacing, type } from '@/theme/tokens';

export default function ExchangeHubScreen() {
  const { exchangeId } = useLocalSearchParams<{ exchangeId: string }>();
  const exchange = useAppStore((s) => s.exchanges.find((e) => e.id === exchangeId));
  const categories = useAppStore((s) => s.categories);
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
      <PaperScreen edges={['left', 'right']} style={styles.center}>
        <Text style={type.body}>This exchange has wandered off.</Text>
      </PaperScreen>
    );
  }

  if (status !== 'revealed' && !hasAnswered(exchange, ME)) {
    return <Redirect href={{ pathname: '/exchange/[exchangeId]/answer', params: { exchangeId: exchange.id } }} />;
  }

  if (status === 'revealed' || status === 'revealable' || (status === 'locked' && exchange.revealPolicy.mode === 'simultaneous')) {
    return <Redirect href={{ pathname: '/exchange/[exchangeId]/reveal', params: { exchangeId: exchange.id } }} />;
  }

  const category = categories.find((c) => c.id === exchange.question.categoryId);

  return (
    <PaperScreen edges={['left', 'right']}>
      <View style={styles.container} testID="exchange-hub">
        <PlayingCard category={category}>
          <QuestionText>{exchange.question.text}</QuestionText>
        </PlayingCard>

        {status === 'one_answered' ? (
          <View style={styles.statusBlock} testID="waiting-state">
            <LetterpressText variant="title" style={styles.centerText}>
              Your answer is sealed
            </LetterpressText>
            <Text style={[type.body, styles.statusCopy]}>
              {stage === 'unseen'
                ? `${partnerName} hasn’t seen it yet.`
                : stage === 'thinking'
                  ? `${partnerName} is thinking…`
                  : `Waiting on ${partnerName}…`}
            </Text>
          </View>
        ) : null}

        {status === 'locked' && exchange.revealPolicy.mode === 'scheduled' ? (
          <View style={styles.statusBlock} testID="sealed-state">
            <LetterpressText variant="title" style={styles.centerText}>
              Sealed
            </LetterpressText>
            <Text style={[type.body, styles.statusCopy]}>Both answers are in. Opens in</Text>
            <CountdownTimer until={exchange.revealPolicy.revealAt} />
          </View>
        ) : null}

        <InkButton label="Back home" variant="outline" onPress={() => router.dismissTo('/')} />
      </View>
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.xl, gap: spacing.xl, justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  centerText: { textAlign: 'center' },
  statusBlock: { gap: spacing.sm, alignItems: 'center' },
  statusCopy: { color: colors.inkFaded, textAlign: 'center' },
});
