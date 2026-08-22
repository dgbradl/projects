import { Pressable, StyleSheet, Text, View } from 'react-native';

import { answerParts, questionParts } from '@/domain/exchangeMachine';
import type { Answer, Category, Exchange, TimelineKind } from '@/domain/types';
import { colors, radii, spacing, type } from '@/theme/tokens';

import { CategoryChip } from './CategoryChip';
import { Lock } from './Icons';

interface Props {
  exchange: Exchange;
  kind: TimelineKind;
  category: Category | undefined;
  partnerName: string;
  /** Whose answer is whose. Locally 'me'/'partner'; once paired, real account ids. */
  myId: string;
  partnerId: string | null;
  onPress: () => void;
}

function dateStamp(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

const kindCopy: Record<TimelineKind, string> = {
  awaiting_you: 'Your turn',
  awaiting_partner: 'Waiting for each other',
  locked: 'Locked until the reveal',
  ready: 'Ready to reveal',
  revealed: '',
};

export function TimelineCard({ exchange, kind, category, partnerName, myId, partnerId, onPress }: Props) {
  const revealed = kind === 'revealed';
  const mine = exchange.answers[myId];
  const theirs = exchange.answers[partnerId ?? ''];

  // The timeline is a summary, so a pair shows the question each of you
  // answered for yourself and what you each said. The guesses, and which guess
  // was aimed at which answer, belong on the reveal screen where they can be
  // laid out side by side.
  const parts = questionParts(exchange);
  const isPair = parts.length > 1;
  const part = isPair ? 1 : 0;

  return (
    <Pressable onPress={onPress} testID={`timeline-${exchange.id}`}>
      <View style={styles.face}>
        <View style={styles.headerRow}>
          <CategoryChip category={category} />
          <Text style={[type.label, styles.date]}>{dateStamp(exchange.createdAt)}</Text>
        </View>
        {isPair ? <Text style={[type.label, styles.pairTag]}>A pair</Text> : null}
        <Text style={[type.title, styles.question]}>{parts[part]}</Text>

        {revealed ? (
          <View style={styles.answers}>
            <View style={styles.answer}>
              <Text style={[type.label, styles.answerLabel]}>Your answer</Text>
              <AnswerLine answer={mine} part={part} />
            </View>
            <View style={styles.divider} />
            <View style={styles.answer}>
              <Text style={[type.label, styles.answerLabel]}>{partnerName}’s answer</Text>
              <AnswerLine answer={theirs} part={part} slant />
            </View>
          </View>
        ) : (
          <View style={styles.sealedRow}>
            {kind === 'locked' || kind === 'awaiting_partner' ? <Lock size={26} color={colors.inkSoft} /> : null}
            <Text style={[type.label, { color: kind === 'ready' ? colors.pinkDeep : colors.inkSoft }]}>
              {kindCopy[kind]}
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

function AnswerLine({ answer, part, slant }: { answer: Answer | undefined; part: number; slant?: boolean }) {
  if (answer?.passed) {
    return <Text style={[type.body, styles.passed]}>Passed on this one.</Text>;
  }
  const text = answer ? (answerParts(answer)[part] ?? '') : '';
  return <Text style={[type.hand, styles.answerText, slant && styles.theirSlant]}>{text || '—'}</Text>;
}

const styles = StyleSheet.create({
  face: {
    backgroundColor: colors.card,
    borderRadius: radii.card,
    padding: spacing.xl,
    gap: spacing.sm,
    marginBottom: spacing.lg,
    shadowColor: colors.ink,
    shadowOpacity: 0.14,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  date: { color: colors.inkSoft, fontSize: 10 },
  question: { color: colors.ink, fontSize: 18, lineHeight: 26 },
  pairTag: { color: colors.inkSoft, fontSize: 10 },
  passed: { color: colors.inkSoft, fontStyle: 'italic' },
  answers: { gap: spacing.md, borderTopWidth: 1, borderTopColor: colors.paperDeep, paddingTop: spacing.md },
  answer: { gap: 2 },
  answerLabel: { color: colors.inkSoft, fontSize: 10 },
  answerText: { color: colors.ink },
  theirSlant: { transform: [{ rotate: '0.4deg' }] },
  divider: { height: 1, backgroundColor: colors.paperDeep },
  sealedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xs },
});
