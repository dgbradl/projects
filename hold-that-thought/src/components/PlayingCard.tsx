import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import type { Category } from '@/domain/types';
import { colors, radii, spacing, type } from '@/theme/tokens';

import { CategoryChip, categoryColor } from './CategoryChip';

interface FaceProps {
  category?: Category;
  children?: ReactNode; // question text or custom content
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

// A question card: linen face, ink border, hard offset shadow — vintage print.
export function PlayingCard({ category, children, footer, style, testID }: FaceProps) {
  return (
    <View style={[styles.wrap, style]} testID={testID}>
      <View style={styles.shadow} />
      <View style={[styles.face, category && { borderColor: categoryColor(category) }]}>
        <View style={styles.innerRule}>
          {category ? <CategoryChip category={category} /> : null}
          <View style={styles.body}>{children}</View>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </View>
    </View>
  );
}

// Card back: deep paper with a diamond-rule ornament, used face-down in reveals.
export function CardBack({ style, label = 'HTT' }: { style?: StyleProp<ViewStyle>; label?: string }) {
  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.shadow} />
      <View style={[styles.face, styles.backFace]}>
        <View style={[styles.innerRule, styles.backRule]}>
          <Svg width={72} height={72} viewBox="0 0 72 72">
            <Circle cx={36} cy={36} r={26} stroke={colors.inkFaded} strokeWidth={2} fill="none" />
            <Circle cx={36} cy={36} r={31} stroke={colors.inkFaded} strokeWidth={1} fill="none" strokeDasharray="3 4" />
            <Line x1={36} y1={14} x2={36} y2={22} stroke={colors.inkFaded} strokeWidth={2} />
            <Line x1={36} y1={50} x2={36} y2={58} stroke={colors.inkFaded} strokeWidth={2} />
            <Line x1={14} y1={36} x2={22} y2={36} stroke={colors.inkFaded} strokeWidth={2} />
            <Line x1={50} y1={36} x2={58} y2={36} stroke={colors.inkFaded} strokeWidth={2} />
          </Svg>
          <Text style={[type.label, styles.backLabel]}>{label}</Text>
        </View>
      </View>
    </View>
  );
}

export function QuestionText({ children }: { children: ReactNode }) {
  return <Text style={[type.question, styles.question]}>{children}</Text>;
}

const styles = StyleSheet.create({
  wrap: {},
  shadow: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: -4,
    bottom: -4,
    borderRadius: radii.card,
    backgroundColor: colors.inkFaded,
  },
  face: {
    backgroundColor: colors.linen,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: radii.card,
    padding: spacing.sm,
    minHeight: 180,
  },
  innerRule: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.paperDeep,
    borderRadius: radii.card - 6,
    padding: spacing.lg,
    gap: spacing.md,
  },
  body: { flex: 1, justifyContent: 'center' },
  footer: {},
  question: { color: colors.ink, textAlign: 'center' },
  backFace: { backgroundColor: colors.paperDeep },
  backRule: { alignItems: 'center', justifyContent: 'center', borderColor: colors.inkFaded },
  backLabel: { color: colors.inkFaded, marginTop: spacing.sm },
});
