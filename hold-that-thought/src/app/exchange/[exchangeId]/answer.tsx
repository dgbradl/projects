import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { InkButton } from '@/components/InkButton';
import { PaperField } from '@/components/PaperField';
import { PaperScreen } from '@/components/PaperScreen';
import { PlayingCard, QuestionText } from '@/components/PlayingCard';
import { hasAnswered } from '@/domain/exchangeMachine';
import { useAppStore } from '@/store/useAppStore';
import { colors, spacing, type } from '@/theme/tokens';

export default function AnswerScreen() {
  const { exchangeId } = useLocalSearchParams<{ exchangeId: string }>();
  const exchange = useAppStore((s) => s.exchanges.find((e) => e.id === exchangeId));
  const categories = useAppStore((s) => s.categories);
  const answer = useAppStore((s) => s.answer);
  const myId = useAppStore((s) => s.myId);
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);

  if (!exchange) {
    return (
      <PaperScreen edges={['left', 'right']} tone="sage" style={styles.centerScreen}>
        <Text style={type.body}>This exchange has wandered off.</Text>
      </PaperScreen>
    );
  }

  const category = categories.find((c) => c.id === exchange.question.categoryId);
  const alreadyAnswered = hasAnswered(exchange, myId);

  async function submit() {
    if (!exchange || !text.trim() || saving) return;
    setSaving(true);
    await answer(exchange.id, text.trim());
    router.replace({ pathname: '/exchange/[exchangeId]', params: { exchangeId: exchange.id } });
  }

  return (
    <PaperScreen edges={['left', 'right', 'bottom']} tone="sage">
      <Stack.Screen options={{ headerStyle: { backgroundColor: colors.sage } }} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
        keyboardVerticalOffset={90}>
        <ScrollView contentContainerStyle={styles.scroll} testID="answer-screen">
          <PlayingCard category={category} style={styles.card}>
            <QuestionText>{exchange.question.text}</QuestionText>
          </PlayingCard>

          {alreadyAnswered ? (
            <Text style={[type.body, styles.done]}>Your answer is already sealed away.</Text>
          ) : (
            <>
              <View style={styles.tag}>
                <Text style={[type.label, styles.tagText]}>Write your answer</Text>
              </View>
              <PaperField
                hand
                placeholder="Start typing…"
                value={text}
                onChangeText={setText}
                multiline
                numberOfLines={5}
                style={styles.input}
                testID="answer-input"
              />
              <InkButton
                label="I’m Done"
                onPress={() => void submit()}
                disabled={!text.trim()}
                testID="seal-answer"
              />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: spacing.xxl },
  centerScreen: { alignItems: 'center', justifyContent: 'center' },
  card: { minHeight: 240 },
  tag: {
    alignSelf: 'center',
    backgroundColor: colors.charcoal,
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
    marginTop: -spacing.xl - 10,
    transform: [{ rotate: '-1.2deg' }],
  },
  tagText: { color: colors.card, fontSize: 11 },
  input: { minHeight: 130 },
  done: { color: colors.ink, textAlign: 'center', fontStyle: 'italic' },
});
