import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';

import { InkButton } from '@/components/InkButton';
import { PaperField } from '@/components/PaperField';
import { PaperScreen } from '@/components/PaperScreen';
import { PlayingCard, QuestionText } from '@/components/PlayingCard';
import { hasAnswered } from '@/domain/exchangeMachine';
import { ME } from '@/domain/types';
import { useAppStore } from '@/store/useAppStore';
import { colors, spacing, type } from '@/theme/tokens';

export default function AnswerScreen() {
  const { exchangeId } = useLocalSearchParams<{ exchangeId: string }>();
  const exchange = useAppStore((s) => s.exchanges.find((e) => e.id === exchangeId));
  const categories = useAppStore((s) => s.categories);
  const answer = useAppStore((s) => s.answer);
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);

  if (!exchange) {
    return (
      <PaperScreen edges={['left', 'right']} style={styles.centerScreen}>
        <Text style={type.body}>This exchange has wandered off.</Text>
      </PaperScreen>
    );
  }

  const category = categories.find((c) => c.id === exchange.question.categoryId);
  const alreadyAnswered = hasAnswered(exchange, ME);

  async function submit() {
    if (!exchange || !text.trim() || saving) return;
    setSaving(true);
    await answer(exchange.id, text.trim());
    router.replace({ pathname: '/exchange/[exchangeId]', params: { exchangeId: exchange.id } });
  }

  return (
    <PaperScreen edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
        keyboardVerticalOffset={90}>
        <ScrollView contentContainerStyle={styles.scroll} testID="answer-screen">
          <PlayingCard category={category}>
            <QuestionText>{exchange.question.text}</QuestionText>
          </PlayingCard>

          {alreadyAnswered ? (
            <Text style={[type.body, styles.done]}>Your answer is already sealed away.</Text>
          ) : (
            <>
              <Text style={[type.label, styles.prompt]}>Write yours — no peeking</Text>
              <PaperField
                hand
                placeholder="Dear you…"
                value={text}
                onChangeText={setText}
                multiline
                numberOfLines={5}
                style={styles.input}
                testID="answer-input"
              />
              <InkButton
                label="Seal my answer"
                onPress={() => void submit()}
                disabled={!text.trim()}
                color={colors.stamp}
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
  prompt: { color: colors.inkFaded },
  input: { minHeight: 140 },
  done: { color: colors.inkFaded, textAlign: 'center', fontStyle: 'italic' },
});
