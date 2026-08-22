import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { InkButton } from '@/components/InkButton';
import { PaperField } from '@/components/PaperField';
import { PaperScreen } from '@/components/PaperScreen';
import { PlayingCard, QuestionText } from '@/components/PlayingCard';
import { hasAnswered, questionParts } from '@/domain/exchangeMachine';
import { useAppStore } from '@/store/useAppStore';
import { colors, spacing, type } from '@/theme/tokens';

export default function AnswerScreen() {
  const { exchangeId } = useLocalSearchParams<{ exchangeId: string }>();
  const exchange = useAppStore((s) => s.exchanges.find((e) => e.id === exchangeId));
  const categories = useAppStore((s) => s.categories);
  const answer = useAppStore((s) => s.answer);
  const pass = useAppStore((s) => s.pass);
  const partnerName = useAppStore((s) => s.settings.partnerName);
  const myId = useAppStore((s) => s.myId);
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  // Passing is written once and cannot be taken back, so it asks first.
  const [confirmingPass, setConfirmingPass] = useState(false);
  // A pair is answered in one sealed pass: the guess, then the truth. `sealed`
  // holds the parts already written. Moving on is deliberately one-way — being
  // able to go back and edit your guess after writing your own answer would
  // hollow out the whole mechanic.
  const [sealed, setSealed] = useState<string[]>([]);

  if (!exchange) {
    return (
      <PaperScreen edges={['left', 'right']} tone="sage" style={styles.centerScreen}>
        <Text style={type.body}>This exchange has wandered off.</Text>
      </PaperScreen>
    );
  }

  const category = categories.find((c) => c.id === exchange.question.categoryId);
  const alreadyAnswered = hasAnswered(exchange, myId);
  const parts = questionParts(exchange);
  const step = Math.min(sealed.length, parts.length - 1);
  const onLastPart = step === parts.length - 1;

  function advance() {
    if (!text.trim()) return;
    setSealed([...sealed, text.trim()]);
    setText('');
  }

  async function submit() {
    if (!exchange || !text.trim() || saving) return;
    setSaving(true);
    await answer(exchange.id, [...sealed, text.trim()]);
    router.replace({ pathname: '/exchange/[exchangeId]', params: { exchangeId: exchange.id } });
  }

  async function submitPass() {
    if (!exchange || saving) return;
    setSaving(true);
    await pass(exchange.id);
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
            {parts.length > 1 ? (
              <Text style={[type.label, styles.stepLabel]}>
                {step + 1} of {parts.length} · {step === 0 ? 'your guess' : 'your own answer'}
              </Text>
            ) : null}
            <QuestionText>{parts[step]}</QuestionText>
          </PlayingCard>

          {alreadyAnswered ? (
            <Text style={[type.body, styles.done]}>Your answer is already sealed away.</Text>
          ) : confirmingPass ? (
            <View style={styles.passConfirm} testID="pass-confirm">
              <Text style={[type.labelBig, styles.passTitle]}>Passing is a complete answer</Text>
              <Text style={[type.body, styles.passCopy]}>
                It seals like any other answer. {partnerName} sees that you passed when you open the
                card together — and nothing before then.
              </Text>
              <InkButton label="Pass on this one" onPress={() => void submitPass()} testID="confirm-pass" />
              <Pressable onPress={() => setConfirmingPass(false)} testID="cancel-pass">
                <Text style={[type.button, styles.passBack]}>Keep writing</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.tag}>
                <Text style={[type.label, styles.tagText]}>
                  {parts.length > 1 && step === 0 ? 'Write your guess' : 'Write your answer'}
                </Text>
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
              {onLastPart ? (
                <InkButton
                  label="I’m Done"
                  onPress={() => void submit()}
                  disabled={!text.trim()}
                  testID="seal-answer"
                />
              ) : (
                <>
                  <InkButton
                    label="Seal it and go on"
                    onPress={advance}
                    disabled={!text.trim()}
                    testID="seal-part"
                  />
                  <Text style={[type.small, styles.oneWay]}>
                    You won’t be able to change this once you read the next one.
                  </Text>
                </>
              )}
              <Pressable onPress={() => setConfirmingPass(true)} testID="pass-link">
                <Text style={[type.button, styles.passLink]}>I’d rather pass on this one</Text>
              </Pressable>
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
  stepLabel: { color: colors.inkSoft, fontSize: 10, textAlign: 'center', marginBottom: spacing.sm },
  oneWay: { color: colors.inkSoft, textAlign: 'center', fontStyle: 'italic' },
  done: { color: colors.ink, textAlign: 'center', fontStyle: 'italic' },
  passLink: { color: colors.ink, textAlign: 'center', textDecorationLine: 'underline', fontSize: 14, opacity: 0.75 },
  passConfirm: { gap: spacing.lg },
  passTitle: { color: colors.ink, textAlign: 'center' },
  passCopy: { color: colors.ink, textAlign: 'center', opacity: 0.8 },
  passBack: { color: colors.ink, textAlign: 'center', textDecorationLine: 'underline', fontSize: 14 },
});
