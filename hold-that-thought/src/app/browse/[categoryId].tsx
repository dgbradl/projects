import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { InkButton } from '@/components/InkButton';
import { PaperScreen } from '@/components/PaperScreen';
import { PlayingCard, QuestionText } from '@/components/PlayingCard';
import { cardsIn, drawable } from '@/domain/cards';
import type { CategoryId } from '@/domain/types';
import { useAppStore } from '@/store/useAppStore';
import { colors, spacing, type } from '@/theme/tokens';

export default function CategoryDeckScreen() {
  const { categoryId } = useLocalSearchParams<{ categoryId: CategoryId }>();
  const allCards = useAppStore((s) => s.cards);
  const grenadesEnabled = useAppStore((s) => s.settings.grenadesEnabled);
  const categories = useAppStore((s) => s.categories);
  const category = categories.find((c) => c.id === categoryId);
  // Cards, not questions: a pair is one card in the deck, never two. And never
  // a grenade unless this couple has asked for them.
  const questions = useMemo(
    () => drawable(cardsIn(allCards, categoryId), grenadesEnabled),
    [allCards, categoryId, grenadesEnabled]
  );
  const [index, setIndex] = useState(0);
  const question = questions[index];

  const tx = useSharedValue(0);

  function cycle(dir: 1 | -1) {
    setIndex((i) => (i + dir + questions.length) % questions.length);
  }

  const swipe = Gesture.Pan()
    .onChange((e) => {
      tx.value += e.changeX;
    })
    .onEnd(() => {
      if (Math.abs(tx.value) > 70) {
        const dir = tx.value < 0 ? 1 : -1;
        tx.value = withTiming(tx.value < 0 ? -400 : 400, { duration: 120 }, () => {
          tx.value = 0;
        });
        runOnJS(cycle)(dir as 1 | -1);
      } else {
        tx.value = withSpring(0);
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { rotateZ: `${tx.value * 0.03}deg` }],
  }));

  if (!category || questions.length === 0) {
    return (
      <PaperScreen edges={['left', 'right']} tone="sage" style={styles.center}>
        <Text style={type.body}>This deck is empty.</Text>
      </PaperScreen>
    );
  }

  return (
    <PaperScreen edges={['left', 'right']} tone="sage">
      <Stack.Screen options={{ title: category.label.toUpperCase(), headerStyle: { backgroundColor: colors.sage } }} />
      <View style={styles.container} testID="deck-screen">
        <Text style={[type.label, styles.counter]}>
          {index + 1} of {questions.length}
        </Text>

        <GestureDetector gesture={swipe}>
          <Animated.View style={cardStyle}>
            <PlayingCard category={category} style={styles.card} testID="deck-card">
              {question.parts.length > 1 ? (
                <View style={styles.parts}>
                  <Text style={[type.label, styles.pairTag]}>A pair · answered together</Text>
                  {question.parts.map((part, i) => (
                    <Text key={i} style={[type.title, styles.partText]}>
                      {part}
                    </Text>
                  ))}
                </View>
              ) : (
                <QuestionText>{question.parts[0]}</QuestionText>
              )}
            </PlayingCard>
          </Animated.View>
        </GestureDetector>

        <Text style={[type.small, styles.hint]}>Swipe the card to browse</Text>

        <View style={styles.controls}>
          <View style={styles.row}>
            <InkButton label="‹ Prev" variant="outline" color={colors.charcoal} onPress={() => cycle(-1)} style={styles.half} />
            <InkButton label="Next ›" variant="outline" color={colors.charcoal} onPress={() => cycle(1)} style={styles.half} testID="next-question" />
          </View>
          <InkButton
            label="Draw random"
            variant="outline"
            color={colors.charcoal}
            onPress={() => setIndex(Math.floor(Math.random() * questions.length))}
            testID="draw-random"
          />
          <InkButton
            label="Ask this one"
            onPress={() => router.push({ pathname: '/ask', params: { questionId: question.id } })}
            testID="ask-this"
          />
        </View>
      </View>
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.xl, gap: spacing.lg, justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  counter: { color: colors.ink, textAlign: 'center', opacity: 0.7 },
  hint: { color: colors.ink, textAlign: 'center', fontStyle: 'italic', opacity: 0.65 },
  card: { minHeight: 260 },
  parts: { gap: spacing.md, alignSelf: 'stretch' },
  pairTag: { color: colors.inkSoft, fontSize: 10, textAlign: 'center' },
  partText: { color: colors.ink, fontSize: 17, lineHeight: 24, textAlign: 'center' },
  controls: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
});
