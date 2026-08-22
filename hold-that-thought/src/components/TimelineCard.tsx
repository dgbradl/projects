import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import type { Category, Exchange, TimelineKind } from '@/domain/types';
import { ME, PARTNER } from '@/domain/types';
import { colors, radii, spacing, type } from '@/theme/tokens';

import { CategoryChip } from './CategoryChip';

interface Props {
  exchange: Exchange;
  kind: TimelineKind;
  category: Category | undefined;
  partnerName: string;
  onPress: () => void;
}

function dateStamp(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function WaxSeal() {
  return (
    <Svg width={44} height={44} viewBox="0 0 44 44">
      <Circle cx={22} cy={22} r={20} fill={colors.stamp} />
      <Circle cx={22} cy={22} r={15} fill="none" stroke={colors.linen} strokeWidth={1.5} strokeDasharray="2 3" />
      <Path d="M22 15 c-3-5-10-2-8 3 c1.5 4 8 8 8 8 s6.5-4 8-8 c2-5-5-8-8-3z" fill={colors.linen} />
    </Svg>
  );
}

const kindCopy: Record<TimelineKind, string> = {
  awaiting_you: 'Your answer is missing',
  awaiting_partner: 'Waiting on their answer',
  locked: 'Sealed',
  ready: 'Ready to open',
  revealed: '',
};

export function TimelineCard({ exchange, kind, category, partnerName, onPress }: Props) {
  const revealed = kind === 'revealed';
  const mine = exchange.answers[ME];
  const theirs = exchange.answers[PARTNER];

  return (
    <Pressable onPress={onPress} testID={`timeline-${exchange.id}`}>
      <View style={styles.wrap}>
        <View style={styles.shadow} />
        <View style={styles.face}>
          <View style={styles.headerRow}>
            <CategoryChip category={category} />
            <Text style={[type.label, styles.date]}>{dateStamp(exchange.createdAt)}</Text>
          </View>
          <Text style={[type.body, styles.question]}>{exchange.question.text}</Text>

          {revealed ? (
            <View style={styles.answers}>
              <Answer label="You" text={mine?.text ?? '—'} slant={-1} />
              <Answer label={partnerName} text={theirs?.text ?? '—'} slant={1} />
            </View>
          ) : (
            <View style={styles.sealedRow}>
              {kind === 'locked' ? <WaxSeal /> : null}
              <Text style={[type.label, { color: kind === 'ready' ? colors.tealDeep : colors.stamp }]}>
                {kindCopy[kind]}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

function Answer({ label, text, slant }: { label: string; text: string; slant: 1 | -1 }) {
  return (
    <View style={styles.answer}>
      <Text style={[type.label, styles.answerLabel]}>{label}</Text>
      <Text style={[type.hand, styles.answerText, { transform: [{ rotate: `${slant * 0.4}deg` }] }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.lg },
  shadow: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: -3,
    bottom: -3,
    borderRadius: radii.card,
    backgroundColor: colors.inkFaded,
  },
  face: {
    backgroundColor: colors.linen,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  date: { color: colors.inkFaded, fontSize: 11 },
  question: { color: colors.ink },
  answers: { gap: spacing.md, borderTopWidth: 1, borderTopColor: colors.paperDeep, paddingTop: spacing.md },
  answer: { gap: 2 },
  answerLabel: { color: colors.inkFaded, fontSize: 10 },
  answerText: { color: colors.ink },
  sealedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
