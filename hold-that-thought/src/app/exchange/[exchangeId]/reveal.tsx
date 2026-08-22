import * as Haptics from 'expo-haptics';
import { Redirect, Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CardFlip } from '@/components/CardFlip';
import { Heart, Sparkle } from '@/components/Icons';
import { InkButton } from '@/components/InkButton';
import { PaperScreen } from '@/components/PaperScreen';
import { CardBack, PlayingCard } from '@/components/PlayingCard';
import { RevealHoldButton } from '@/components/RevealHoldButton';
import { findCard } from '@/domain/cards';
import { answerParts, questionParts, statusOf } from '@/domain/exchangeMachine';
import type { Answer, Grenade } from '@/domain/types';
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
  const cards = useAppStore((s) => s.cards);
  const impatient = useAppStore((s) => s.settings.impatientMode);
  const grenadeBank = useAppStore((s) => s.grenades);
  const myId = useAppStore((s) => s.myId);
  const partnerId = useAppStore((s) => s.partnerId);

  // captured once on mount: skip the flip ceremony when returning to an
  // already-revealed exchange
  const [wasRevealedAtMount] = useState(() => (exchange ? exchange.revealedAt !== null : false));
  const [opened, setOpened] = useState(false);
  const [partnerPresent, setPartnerPresent] = useState(false);
  const [offerDismissed, setOfferDismissed] = useState(false);
  // A grenade is framed before it opens and held quiet afterwards.
  const [heldLongEnough, setHeldLongEnough] = useState(false);
  const [consent, setConsent] = useState({ mine: false, theirs: false });

  // A Deep card earns a gentler exit than "Next Question". Intensity is not
  // snapshotted on the exchange, so it is looked up by card id — which is
  // stable content, not a position. Custom questions have no intensity, and a
  // retired question resolves to nothing; both fall back to the plain footer.
  const card = useMemo(() => {
    const questionId = exchange?.question.questionId;
    return questionId ? findCard(cards, questionId) : undefined;
  }, [cards, exchange?.question.questionId]);
  const isDeep = card?.intensity === 3;
  // Resolved from the id the exchange snapshotted, so a card that is later
  // retired — or that the couple has since switched grenades off for — keeps
  // the framing it was opened with. findCard is the fallback for exchanges
  // created before the id was snapshotted.
  const grenadeId = exchange?.question.grenadeId ?? null;
  const grenade = grenadeBank.find((g) => g.id === grenadeId) ?? card?.grenade ?? null;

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

  // Both of you have to agree before this one opens. Subscribed the same way
  // presence is, and for the same reason: the other half of this is happening
  // on another device.
  const needsConsent = grenade !== null && !alreadyRevealed;
  useEffect(() => {
    if (!exchangeId || !needsConsent) return;
    return getRepos().partner.subscribeConsent(exchangeId, setConsent);
  }, [exchangeId, needsConsent]);

  // The quiet after a grenade opens, before anything asks you to respond.
  // Impatient mode shortens it for the same reason it hurries the partner:
  // nobody can sit through this thirty times while working on the screen.
  const quietMs = impatient ? 2_000 : 30_000;
  const opening = opened && grenade !== null && !wasRevealedAtMount;
  useEffect(() => {
    if (!opening) return;
    const t = setTimeout(() => setHeldLongEnough(true), quietMs);
    return () => clearTimeout(t);
  }, [opening, quietMs]);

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

  // "You both answered!" with a heart is the right note for a sandwich question.
  // It is the wrong one over a Deep card, where it collides with the unhurried
  // exit below it, and over a pass, where cheering at someone for declining
  // reads as either oblivious or pointed. Same fact either way — a pass IS an
  // answer, and the line still says both of you gave one — just not a fanfare.
  const gentle = isDeep || mine?.passed === true || theirs?.passed === true;

  const parts = questionParts(exchange);
  const isPairCard = parts.length > 1;
  // One agreement is not enough, and this is only the client's view of it —
  // the security rules refuse the reveal until both are on the server.
  const bothAgreed = consent.mine && consent.theirs;

  async function agree() {
    if (!exchange) return;
    await getRepos().partner.recordConsent(exchange.id);
  }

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
        {grenade && !bothAgreed && !showFlipped ? (
          <View style={styles.ritual} testID="grenade-frame">
            <View style={styles.headingRow}>
              <Sparkle size={13} color="rgba(38,34,29,0.5)" />
              <Text style={[type.script, styles.heading]}>Before you open this</Text>
              <Sparkle size={13} color="rgba(38,34,29,0.5)" />
            </View>
            <Text style={[type.body, styles.subhead]}>“{exchange.question.text}”</Text>
            <Text style={[type.body, styles.frameCopy]}>{grenade.frame}</Text>
            <Text style={[type.body, styles.frameCopy]}>{grenade.beforeReveal}</Text>

            {consent.mine ? (
              <View style={styles.waiting} testID="grenade-waiting">
                <Text style={[type.body, styles.frameCopy]}>
                  You agreed. Waiting for {partnerName} to agree on their side.
                </Text>
                <Text style={[type.small, styles.quiet]}>
                  Nothing opens until they do — not on your phone, and not on theirs.
                </Text>
              </View>
            ) : (
              <InkButton label="I agree" onPress={() => void agree()} testID="grenade-agree" />
            )}

            <Pressable onPress={() => router.dismissTo('/')} testID="grenade-not-yet">
              <Text style={[type.button, styles.nextLink]}>Not tonight</Text>
            </Pressable>
          </View>
        ) : null}

        {status === 'locked' && simultaneous && !showFlipped && (!grenade || bothAgreed) ? (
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

        {status === 'revealable' && !showFlipped && (!grenade || bothAgreed) ? (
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
            {gentle ? (
              <View style={styles.bothRow} testID="reveal-note-quiet">
                <Text style={[type.body, styles.subhead]}>You both answered.</Text>
              </View>
            ) : (
              <View style={styles.bothRow} testID="reveal-note-warm">
                <Text style={[type.body, styles.subhead]}>You both answered! </Text>
                <Heart size={15} color={colors.pinkDeep} />
              </View>
            )}

            <CardFlip
              flipped={showFlipped}
              delayMs={animate ? 250 : 0}
              durationMs={animate ? 700 : 0}
              front={<CardBack style={styles.cardSize} label="TOGETHER" />}
              back={
                <PlayingCard category={category} style={styles.cardSize}>
                  {isPairCard ? (
                    <>
                      {/* Each guess sits beside the answer it was guessing at —
                          not beside its own author's answer. */}
                      <Text style={[type.title, styles.questionSmall]}>{parts[1]}</Text>
                      <View style={styles.answerBlock}>
                        <Text style={[type.label, styles.who]}>You guessed</Text>
                        <AnswerBody answer={mine} part={0} />
                      </View>
                      <View style={styles.answerBlock}>
                        <Text style={[type.label, styles.who]}>{partnerName} said</Text>
                        <AnswerBody answer={theirs} part={1} slant />
                      </View>
                      <View style={styles.divider} />
                      <View style={styles.answerBlock}>
                        <Text style={[type.label, styles.who]}>{partnerName} guessed</Text>
                        <AnswerBody answer={theirs} part={0} slant />
                      </View>
                      <View style={styles.answerBlock}>
                        <Text style={[type.label, styles.who]}>You said</Text>
                        <AnswerBody answer={mine} part={1} />
                      </View>
                      <Text style={[type.small, styles.noScore]}>
                        Not a score — just what each of you saw.
                      </Text>
                    </>
                  ) : (
                    <>
                      <Text style={[type.title, styles.questionSmall]}>{exchange.question.text}</Text>
                      <View style={styles.answerBlock}>
                        <Text style={[type.label, styles.who]}>Your answer</Text>
                        <AnswerBody answer={mine} />
                      </View>
                      <View style={styles.divider} />
                      <View style={styles.answerBlock}>
                        <Text style={[type.label, styles.who]}>{partnerName}’s answer</Text>
                        <AnswerBody answer={theirs} slant />
                      </View>
                    </>
                  )}
                </PlayingCard>
              }
            />

            {grenade ? (
              <GrenadeAfter grenade={grenade} ready={heldLongEnough || wasRevealedAtMount} />
            ) : null}

            {isDeep && !offerDismissed ? (
              <View style={styles.afterDeep} testID="after-deep">
                <Text style={[type.script, styles.heading]}>No rush</Text>
                <InkButton
                  label="Stay here"
                  variant="outline"
                  color={colors.charcoal}
                  onPress={() => setOfferDismissed(true)}
                  testID="stay-here"
                />
                <InkButton
                  label="Take a breath"
                  variant="outline"
                  color={colors.charcoal}
                  onPress={() => router.dismissTo('/')}
                  testID="take-a-breath"
                />
                {/* Banana Peel is the deck that earns ease and laughter, and it
                    opens on its lightest card. */}
                <InkButton
                  label="Choose something lighter"
                  onPress={() =>
                    router.dismissTo({ pathname: '/browse/[categoryId]', params: { categoryId: 'silly' } })
                  }
                  testID="something-lighter"
                />
              </View>
            ) : (
              <>
                <InkButton label="Back Home" onPress={() => router.dismissTo('/')} />
                <Pressable onPress={() => router.dismissTo('/browse')} testID="next-question-link">
                  <Text style={[type.button, styles.nextLink]}>Next Question</Text>
                </Pressable>
              </>
            )}
          </View>
        ) : null}
      </ScrollView>
    </PaperScreen>
  );
}

// A pass is an answer, so it gets the same slot — just said plainly rather than
// rendered as empty handwriting.
// The listener speaks first, and only after the room has been quiet a while.
function GrenadeAfter({ grenade, ready }: { grenade: Grenade; ready: boolean }) {
  if (!ready) {
    return (
      <Text style={[type.small, styles.quiet]} testID="grenade-quiet">
        Take a minute with this before either of you says anything.
      </Text>
    );
  }
  return (
    <View style={styles.after} testID="grenade-after">
      <Text style={[type.label, styles.afterTitle]}>Whoever is listening speaks first</Text>
      {grenade.listenerScript.map((line) => (
        <Text key={line} style={[type.body, styles.frameCopy]}>
          {line}
        </Text>
      ))}
      <View style={styles.divider} />
      <Text style={[type.body, styles.frameCopy]}>{grenade.afterReveal}</Text>
      <Text style={[type.small, styles.quiet]}>{grenade.pause}</Text>
    </View>
  );
}

function AnswerBody({
  answer,
  part = 0,
  slant,
}: {
  answer: Answer | undefined;
  part?: number;
  slant?: boolean;
}) {
  if (answer?.passed) {
    return <Text style={[type.body, styles.passed]}>Passed on this one.</Text>;
  }
  const text = answer ? (answerParts(answer)[part] ?? '') : '';
  return <Text style={[type.hand, styles.answer, slant && styles.theirSlant]}>{text || '—'}</Text>;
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
  passed: { color: colors.inkSoft, textAlign: 'center', fontStyle: 'italic' },
  afterDeep: { gap: spacing.md, marginTop: spacing.sm },
  noScore: { color: colors.inkSoft, textAlign: 'center', fontStyle: 'italic', marginTop: spacing.md },
  frameCopy: { color: colors.ink, textAlign: 'center', opacity: 0.85 },
  after: { gap: spacing.md, marginTop: spacing.sm },
  afterTitle: { color: colors.inkSoft, textAlign: 'center' },
  quiet: { color: colors.inkSoft, textAlign: 'center', fontStyle: 'italic' },
  waiting: { gap: spacing.sm },
});
