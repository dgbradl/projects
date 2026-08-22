import * as Haptics from 'expo-haptics';
import { Redirect, Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CardFlip } from '@/components/CardFlip';
import { Heart, Sparkle } from '@/components/Icons';
import { InkButton } from '@/components/InkButton';
import { PaperScreen } from '@/components/PaperScreen';
import { CardBack, PlayingCard } from '@/components/PlayingCard';
import { RevealHoldButton } from '@/components/RevealHoldButton';
import { statusOf } from '@/domain/exchangeMachine';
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
  const myId = useAppStore((s) => s.myId);
  const partnerId = useAppStore((s) => s.partnerId);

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
      <PaperScreen edges={['left', 'right']} tone="sage" style={styles.center}>
        <Text style={type.body}>This exchange has wandered off.</Text>
      </PaperScreen>
    );
  }

  // not ready for this screen — bounce back to the hub
  if (status === 'asked' || status === 'one_answered' || (status === 'locked' && !simultaneous)) {
    return <Redirect href={{ pathname: '/exchange/[exchangeId]', params: { exchangeId: exchange.id } }} />;
  }

  const category = categories.find((c) => c.id === exchange.question.categoryId);
  const mine = exchange.answers[myId];
  const theirs = exchange.answers[partnerId ?? ''];
  const showFlipped = opened || wasRevealedAtMount;
  const animate = opened && !wasRevealedAtMount;

  async function open() {
    if (!exchange) return;
    await reveal(exchange.id);
    buzz();
    setOpened(true);
  }

  return (
    <PaperScreen edges={['left', 'right', 'bottom']} tone="sage">
      <Stack.Screen options={{ headerStyle: { backgroundColor: colors.sage }, title: '' }} />
      <ScrollView contentContainerStyle={styles.scroll} testID="reveal-screen">
        {status === 'locked' && simultaneous && !showFlipped ? (
          <View style={styles.ritual} testID="hold-ritual">
            <View style={styles.headingRow}>
              <Sparkle size={13} color="rgba(38,34,29,0.5)" />
              <Text style={[type.script, styles.heading]}>Open it together</Text>
              <Sparkle size={13} color="rgba(38,34,29,0.5)" />
            </View>
            <Text style={[type.body, styles.subhead]}>“{exchange.question.text}”</Text>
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
            <View style={styles.headingRow}>
              <Sparkle size={13} color="rgba(38,34,29,0.5)" />
              <Text style={[type.script, styles.heading]}>Ready to reveal</Text>
              <Sparkle size={13} color="rgba(38,34,29,0.5)" />
            </View>
            <Text style={[type.body, styles.subhead]}>“{exchange.question.text}”</Text>
            <InkButton label="Turn the card" onPress={() => void open()} testID="open-cards" />
          </View>
        ) : null}

        {showFlipped || status === 'revealed' ? (
          <View style={styles.cards} testID="revealed-cards">
            <View style={styles.headingRow}>
              <Sparkle size={13} color="rgba(38,34,29,0.5)" />
              <Text style={[type.script, styles.heading]}>Revealed</Text>
              <Sparkle size={13} color="rgba(38,34,29,0.5)" />
            </View>
            <View style={styles.bothRow}>
              <Text style={[type.body, styles.subhead]}>You both answered! </Text>
              <Heart size={15} color={colors.pinkDeep} />
            </View>

            <CardFlip
              flipped={showFlipped}
              delayMs={animate ? 250 : 0}
              durationMs={animate ? 700 : 0}
              front={<CardBack style={styles.cardSize} label="TOGETHER" />}
              back={
                <PlayingCard category={category} style={styles.cardSize}>
                  <Text style={[type.title, styles.questionSmall]}>{exchange.question.text}</Text>
                  <View style={styles.answerBlock}>
                    <Text style={[type.label, styles.who]}>Your answer</Text>
                    <Text style={[type.hand, styles.answer]}>{mine?.text ?? '—'}</Text>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.answerBlock}>
                    <Text style={[type.label, styles.who]}>{partnerName}’s answer</Text>
                    <Text style={[type.hand, styles.answer, styles.theirSlant]}>{theirs?.text ?? '—'}</Text>
                  </View>
                </PlayingCard>
              }
            />

            <InkButton label="Back Home" onPress={() => router.dismissTo('/')} />
            <Pressable onPress={() => router.dismissTo('/browse')} testID="next-question-link">
              <Text style={[type.button, styles.nextLink]}>Next Question</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1, justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  heading: { color: colors.ink, textAlign: 'center' },
  bothRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  subhead: { color: colors.ink, textAlign: 'center', opacity: 0.8 },
  ritual: { gap: spacing.xl },
  cards: { gap: spacing.lg },
  cardSize: { minHeight: 320 },
  questionSmall: { color: colors.ink, fontSize: 18, lineHeight: 26, textAlign: 'center' },
  answerBlock: { alignItems: 'center', gap: 2, marginTop: spacing.md },
  who: { color: colors.inkSoft, fontSize: 10 },
  answer: { color: colors.ink, textAlign: 'center' },
  theirSlant: { transform: [{ rotate: '0.4deg' }] },
  divider: { height: 1, backgroundColor: colors.paperDeep, marginVertical: spacing.sm, marginHorizontal: spacing.xl },
  nextLink: { color: colors.ink, textAlign: 'center', textDecorationLine: 'underline', fontSize: 15 },
});
