import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing, type } from '@/theme/tokens';

const HOLD_MS = 3000;

interface Props {
  partnerPresent: boolean;
  partnerName: string;
  onHoldStart: () => void; // tells the partner service we're here
  onHoldEnd: () => void;
  onComplete: () => void;
  testID?: string;
}

// "Open together": press and hold; once the partner is also holding, ink fills
// the button over 3s. Release early and it drains back — both must stay.
export function RevealHoldButton({ partnerPresent, partnerName, onHoldStart, onHoldEnd, onComplete, testID }: Props) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const bothHolding = holding && partnerPresent;

  useEffect(() => {
    if (done || !bothHolding) return;
    const startedAt = Date.now();
    let fired = false;
    const t = setInterval(() => {
      const p = Math.min(1, (Date.now() - startedAt) / HOLD_MS);
      setProgress(p);
      if (p >= 1 && !fired) {
        fired = true;
        clearInterval(t);
        setDone(true);
        onComplete();
      }
    }, 50);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bothHolding, done]);

  // stale progress from an interrupted hold is hidden, not reset in an effect
  const shownProgress = done ? 1 : bothHolding ? progress : 0;

  const status = !holding
    ? 'Press and hold to open together'
    : !partnerPresent
      ? `Waiting for ${partnerName} to hold…`
      : 'Keep holding…';

  return (
    <View style={styles.wrap}>
      <Text style={[type.small, styles.status]}>{status}</Text>
      <View style={styles.buttonWrap}>
        <View style={styles.shadow} />
        <Pressable
          testID={testID}
          onPressIn={() => {
            setHolding(true);
            onHoldStart();
          }}
          onPressOut={() => {
            setHolding(false);
            if (!done) onHoldEnd();
          }}
          style={styles.face}>
          <View style={[styles.fill, { width: `${shownProgress * 100}%` }]} />
          <Text style={[type.labelBig, styles.label]}>Hold to open</Text>
        </Pressable>
      </View>
      <View style={styles.presenceRow}>
        <Dot on={holding} label="You" />
        <Dot on={partnerPresent} label={partnerName} />
      </View>
    </View>
  );
}

function Dot({ on, label }: { on: boolean; label: string }) {
  return (
    <View style={styles.dotRow}>
      <View style={[styles.dot, { backgroundColor: on ? colors.tealDeep : colors.paperDeep }]} />
      <Text style={[type.small, { color: colors.inkFaded }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md, alignItems: 'stretch' },
  status: { color: colors.ink, textAlign: 'center', opacity: 0.75 },
  buttonWrap: {},
  shadow: {
    position: 'absolute',
    top: 3,
    left: 0,
    right: 0,
    bottom: -3,
    borderRadius: radii.button,
    backgroundColor: 'rgba(38,34,29,0.25)',
  },
  face: {
    borderWidth: 2,
    borderColor: colors.charcoal,
    borderRadius: radii.button,
    backgroundColor: colors.card,
    overflow: 'hidden',
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: colors.pink,
  },
  label: { color: colors.ink },
  presenceRow: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xl },
  dotRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: colors.ink },
});
