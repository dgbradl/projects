import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { CardBack } from './PlayingCard';

const N = 6;
const CARD_W = 150;
const CARD_H = 210;
const DRAW_THRESHOLD = -80;

interface Props {
  onDraw: () => void;
  shuffleSignal: number; // bump to trigger the scatter-and-resettle animation
}

function fanRotation(i: number): number {
  return -12 + (24 * i) / (N - 1);
}

function FanCard({ index, shuffleSignal }: { index: number; shuffleSignal: number }) {
  const rotate = useSharedValue(fanRotation(index));
  const tx = useSharedValue(index * 6 - (N - 1) * 3);
  const ty = useSharedValue(Math.abs(index - (N - 1) / 2) * 6);

  useEffect(() => {
    if (shuffleSignal === 0) return;
    const scatterR = (Math.random() - 0.5) * 60;
    const scatterX = (Math.random() - 0.5) * 160;
    const scatterY = (Math.random() - 0.5) * 80;
    const delay = index * 40;
    rotate.value = withDelay(
      delay,
      withSequence(withTiming(scatterR, { duration: 160 }), withSpring(fanRotation(index), { damping: 12 }))
    );
    tx.value = withDelay(
      delay,
      withSequence(withTiming(scatterX, { duration: 160 }), withSpring(index * 6 - (N - 1) * 3, { damping: 12 }))
    );
    ty.value = withDelay(
      delay,
      withSequence(
        withTiming(scatterY, { duration: 160 }),
        withSpring(Math.abs(index - (N - 1) / 2) * 6, { damping: 12 })
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shuffleSignal]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { rotateZ: `${rotate.value}deg` }],
  }));

  return (
    <Animated.View style={[styles.card, style]}>
      <CardBack style={{ width: CARD_W, height: CARD_H }} />
    </Animated.View>
  );
}

// Fanned face-down deck. Drag the top card upward past the threshold to draw.
export function CardFan({ onDraw, shuffleSignal }: Props) {
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);

  const pan = Gesture.Pan()
    .onChange((e) => {
      dragX.value += e.changeX;
      dragY.value += e.changeY;
    })
    .onEnd(() => {
      if (dragY.value < DRAW_THRESHOLD) {
        dragY.value = withTiming(-260, { duration: 180 }, () => {
          dragX.value = 0;
          dragY.value = 0;
        });
        runOnJS(onDraw)();
      } else {
        dragX.value = withSpring(0);
        dragY.value = withSpring(0);
      }
    });

  const topStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: dragX.value },
      { translateY: dragY.value },
      { rotateZ: `${fanRotation(N - 1) + dragX.value * 0.05}deg` },
    ],
  }));

  return (
    <View style={styles.stage} testID="card-fan">
      {Array.from({ length: N - 1 }, (_, i) => (
        <FanCard key={i} index={i} shuffleSignal={shuffleSignal} />
      ))}
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.card, topStyle]}>
          <CardBack style={{ width: CARD_W, height: CARD_H }} label="DRAW ME" />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    height: CARD_H + 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { position: 'absolute' },
});
