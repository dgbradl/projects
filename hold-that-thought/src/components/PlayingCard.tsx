import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import type { Category } from '@/domain/types';
import { colors, radii, spacing, type } from '@/theme/tokens';

import { CategoryChip } from './CategoryChip';
import { Sparkle } from './Icons';

interface FaceProps {
  category?: Category;
  children?: ReactNode; // question text or custom content
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

// Cream question card with the stacked-paper effect from the design file:
// two offset sheets peeking out behind, script category, sparkle accents.
export function PlayingCard({ category, children, footer, style, testID }: FaceProps) {
  return (
    <View style={[styles.wrap, style]} testID={testID}>
      <View style={[styles.sheet, styles.sheetBack]} />
      <View style={[styles.sheet, styles.sheetMid]} />
      <View style={styles.face}>
        <View style={styles.sparkleTL}>
          <Sparkle size={12} color="rgba(38,34,29,0.35)" />
        </View>
        <View style={styles.sparkleBR}>
          <Sparkle size={16} color="rgba(38,34,29,0.35)" />
        </View>
        {category ? <CategoryChip category={category} /> : null}
        <View style={styles.body}>{children}</View>
        {footer ? <View>{footer}</View> : null}
      </View>
    </View>
  );
}

// Face-down card: charcoal sheet with a sparkle monogram.
export function CardBack({ style, label = 'HTT' }: { style?: StyleProp<ViewStyle>; label?: string }) {
  return (
    <View style={[styles.wrap, style]}>
      <View style={[styles.sheet, styles.sheetBack]} />
      <View style={[styles.sheet, styles.sheetMid]} />
      <View style={[styles.face, styles.backFace]}>
        <Sparkle size={34} color={colors.pink} />
        <Text style={[type.label, styles.backLabel]}>{label}</Text>
      </View>
    </View>
  );
}

export function QuestionText({ children }: { children: ReactNode }) {
  return <Text style={[type.question, styles.question]}>{children}</Text>;
}

const styles = StyleSheet.create({
  wrap: {},
  sheet: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radii.card,
    backgroundColor: colors.card,
    shadowColor: colors.ink,
    shadowOpacity: 0.15,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  sheetBack: { transform: [{ rotate: '2.2deg' }, { translateY: 4 }], backgroundColor: '#EFE8D8' },
  sheetMid: { transform: [{ rotate: '-1.4deg' }, { translateY: 2 }], backgroundColor: '#F4EEDF' },
  face: {
    backgroundColor: colors.card,
    borderRadius: radii.card,
    padding: spacing.xl,
    minHeight: 180,
    gap: spacing.md,
    shadowColor: colors.ink,
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  sparkleTL: { position: 'absolute', top: 14, left: 16 },
  sparkleBR: { position: 'absolute', bottom: 16, right: 18 },
  body: { flex: 1, justifyContent: 'center' },
  question: { color: colors.ink, textAlign: 'center' },
  backFace: { backgroundColor: colors.charcoal, alignItems: 'center', justifyContent: 'center' },
  backLabel: { color: colors.card, marginTop: spacing.md },
});
