import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Category, Exchange, TimelineKind } from '@/domain/types';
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

  return (
    <Pressable onPress={onPress} testID={`timeline-${exchange.id}`}>
      <View style={styles.face}>
        <View style={styles.headerRow}>
          <CategoryChip category={category} />
          <Text style={[type.label, styles.date]}>{dateStamp(exchange.createdAt)}</Text>
        </View>
        <Text style={[type.title, styles.question]}>{exchange.question.text}</Text>

        {revealed ? (
          <View style={styles.answers}>
            <View style={styles.answer}>
              <Text style={[type.label, styles.answerLabel]}>Your answer</Text>
              <Text style={[type.hand, styles.answerText]}>{mine?.text ?? '—'}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.answer}>
              <Text style={[type.label, styles.answerLabel]}>{partnerName}’s answer</Text>
              <Text style={[type.hand, styles.answerText, styles.theirSlant]}>{theirs?.text ?? '—'}</Text>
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
  answers: { gap: spacing.md, borderTopWidth: 1, borderTopColor: colors.paperDeep, paddingTop: spacing.md },
  answer: { gap: 2 },
  answerLabel: { color: colors.inkSoft, fontSize: 10 },
  answerText: { color: colors.ink },
  theirSlant: { transform: [{ rotate: '0.4deg' }] },
  divider: { height: 1, backgroundColor: colors.paperDeep },
  sealedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xs },
});
