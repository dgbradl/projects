import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

interface Props {
  flipped: boolean;
  front: React.ReactNode; // face-down side (card back)
  back: React.ReactNode; // revealed side (card face)
  delayMs?: number;
  durationMs?: number;
  style?: StyleProp<ViewStyle>;
}

// 3D card flip. backfaceVisibility is unreliable on web, so each side also
// snaps opacity at the 90° midpoint — the reliable cross-platform fallback.
export function CardFlip({ flipped, front, back, delayMs = 0, durationMs = 600, style }: Props) {
  const progress = useSharedValue(flipped ? 1 : 0);

  useEffect(() => {
    const to = flipped ? 1 : 0;
    progress.value = withDelay(delayMs, withTiming(to, { duration: durationMs, easing: Easing.inOut(Easing.cubic) }));
  }, [flipped, delayMs, durationMs, progress]);

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(progress.value, [0, 1], [0, 180])}deg` }],
    opacity: progress.value < 0.5 ? 1 : 0,
  }));

  const backStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(progress.value, [0, 1], [180, 360])}deg` }],
    opacity: progress.value < 0.5 ? 0 : 1,
  }));

  return (
    <View style={style}>
      <Animated.View style={[styles.side, backStyle]}>{back}</Animated.View>
      <Animated.View style={[styles.side, styles.overlay, frontStyle]}>{front}</Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  side: { backfaceVisibility: 'hidden' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
});
