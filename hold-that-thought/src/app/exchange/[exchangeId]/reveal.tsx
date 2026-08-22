import * as Haptics from 'expo-haptics';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CardFlip } from '@/components/CardFlip';
import { InkButton } from '@/components/InkButton';
import { LetterpressText } from '@/components/LetterpressText';
import { PaperScreen } from '@/components/PaperScreen';
import { CardBack, PlayingCard } from '@/components/PlayingCard';
import { RevealHoldButton } from '@/components/RevealHoldButton';
import { statusOf } from '@/domain/exchangeMachine';
import { ME, PARTNER } from '@/domain/types';
import { getRepos, useAppStore } from '@/store/useAppStore';
import { colors, spacing, type } from '@/theme/tokens';

function buzz() {
  if (Platform.OS !== 'web') {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }
}

export default function RevealScreen() {
  const { exchangeId } = useLocalSearchParams<{ exchangeId: string }>();
  const exchange = useAppStore((s) => s.exchanges.find((e) => e.id === exchangeId));
  const categories = useAppStore((s) => s.categories);
  const partnerName = useAppStore((s) => s.settings.partnerName);
  const now = useAppStore((s) => s.now);
  const reveal = useAppStore((s) => s.reveal);

  // captured once on mount: skip the flip ceremony when returning to an
  // already-revealed exchange
  const [wasRevealedAtMount] = useState(() => (exchange ? exchange.revealedAt !== null : false));
  const [opened, setOpened] = useState(false);
  const [partnerPresent, setPartnerPresent] = useState(false);

  const status = exchange ? statusOf(exchange, now) : null;
  const simultaneous = exchange?.revealPolicy.mode === 'simultaneous';

  // Presence ritual wiring for "open together". Depend on stable primitives:
  // the exchange object's identity changes on every repo tick, and re-running
  // this effect would release the partner's presence mid-hold.
  const alreadyRevealed = exchange ? exchange.revealedAt !== null : true;
  useEffect(() => {
    if (!exchangeId || !simultaneous || alreadyRevealed) return;
    const partner = getRepos().partner;
    const unsub = partner.subscribePresence(exchangeId, setPartnerPresent);
    return () => {
      unsub();
      partner.releasePresence(exchangeId);
    };
  }, [exchangeId, simultaneous, alreadyRevealed]);

  if (!exchange) {
    return (
      <PaperScreen edges={['left', 'right']} style={styles.center}>
        <Text style={type.body}>This exchange has wandered off.</Text>
      </PaperScreen>
    );
  }

  // not ready for this screen — bounce back to the hub
  if (status === 'asked' || status === 'one_answered' || (status === 'locked' && !simultaneous)) {
    return <Redirect href={{ pathname: '/exchange/[exchangeId]', params: { exchangeId: exchange.id } }} />;
  }

  const category = categories.find((c) => c.id === exchange.question.categoryId);
  const mine = exchange.answers[ME];
  const theirs = exchange.answers[PARTNER];
  const showFlipped = opened || wasRevealedAtMount;
  const animate = opened && !wasRevealedAtMount;

  async function open() {
    if (!exchange) return;
    await reveal(exchange.id);
    buzz();
    setOpened(true);
  }

  return (
    <PaperScreen edges={['left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} testID="reveal-screen">
        <Text style={[type.body, styles.question]}>{exchange.question.text}</Text>

        {status === 'locked' && simultaneous && !showFlipped ? (
          <View style={styles.ritual} testID="hold-ritual">
            <LetterpressText variant="title" style={styles.centerText}>
              Open it together
            </LetterpressText>
            <RevealHoldButton
              partnerPresent={partnerPresent}
              partnerName={partnerName}
              onHoldStart={() => getRepos().partner.requestPresence(exchange.id)}
              onHoldEnd={() => getRepos().partner.releasePresence(exchange.id)}
              onComplete={() => void open()}
              testID="hold-button"
            />
          </View>
        ) : null}

        {status === 'revealable' && !showFlipped ? (
          <View style={styles.ritual}>
            <LetterpressText variant="title" style={styles.centerText}>
              Both answers are in
            </LetterpressText>
            <InkButton label="Turn the cards" onPress={() => void open()} color={colors.stamp} testID="open-cards" />
          </View>
        ) : null}

        {showFlipped || status === 'revealed' ? (
          <View style={styles.cards} testID="revealed-cards">
            <CardFlip
              flipped={showFlipped}
              delayMs={animate ? 200 : 0}
              durationMs={animate ? 600 : 0}
              front={<CardBack style={styles.cardSize} label="YOU" />}
              back={
                <PlayingCard category={category} style={styles.cardSize}>
                  <Text style={[type.label, styles.who]}>You</Text>
                  <Text style={[type.hand, styles.answer]}>{mine?.text ?? '—'}</Text>
                </PlayingCard>
              }
            />
            <CardFlip
              flipped={showFlipped}
              delayMs={animate ? 900 : 0}
              durationMs={animate ? 600 : 0}
              front={<CardBack style={styles.cardSize} label={partnerName.toUpperCase()} />}
              back={
                <PlayingCard category={category} style={styles.cardSize}>
                  <Text style={[type.label, styles.who]}>{partnerName}</Text>
                  <Text style={[type.hand, styles.answer, styles.theirSlant]}>{theirs?.text ?? '—'}</Text>
                </PlayingCard>
              }
            />
            <InkButton label="Back home" variant="outline" onPress={() => router.dismissTo('/')} />
          </View>
        ) : null}
      </ScrollView>
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.xl, gap: spacing.xl, paddingBottom: spacing.xxl },
  center: { alignItems: 'center', justifyContent: 'center' },
  centerText: { textAlign: 'center' },
  question: { color: colors.inkFaded, textAlign: 'center', fontStyle: 'italic' },
  ritual: { gap: spacing.xl, marginTop: spacing.xxl },
  cards: { gap: spacing.xl },
  cardSize: { minHeight: 170 },
  who: { color: colors.inkFaded, fontSize: 10 },
  answer: { color: colors.ink },
  theirSlant: { transform: [{ rotate: '0.4deg' }] },
});
