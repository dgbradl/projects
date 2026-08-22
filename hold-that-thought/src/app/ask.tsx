import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { categoryColor } from '@/components/CategoryChip';
import { InkButton } from '@/components/InkButton';
import { PaperField } from '@/components/PaperField';
import { PaperScreen } from '@/components/PaperScreen';
import { PlayingCard, QuestionText } from '@/components/PlayingCard';
import { findCard } from '@/domain/cards';
import type { CategoryId, RevealPolicy } from '@/domain/types';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, type } from '@/theme/tokens';

type PolicyChoice = 'instant' | 'tonight' | 'tomorrow' | 'five_min' | 'together';

function policyFrom(choice: PolicyChoice): RevealPolicy {
  const now = new Date();
  switch (choice) {
    case 'instant':
      return { mode: 'instant' };
    case 'together':
      return { mode: 'simultaneous' };
    case 'five_min':
      return { mode: 'scheduled', revealAt: Date.now() + 5 * 60_000 };
    case 'tonight': {
      const t = new Date(now);
      t.setHours(21, 0, 0, 0);
      if (t.getTime() <= now.getTime()) t.setDate(t.getDate() + 1);
      return { mode: 'scheduled', revealAt: t.getTime() };
    }
    case 'tomorrow': {
      const t = new Date(now);
      t.setDate(t.getDate() + 1);
      t.setHours(9, 0, 0, 0);
      return { mode: 'scheduled', revealAt: t.getTime() };
    }
  }
}

const policyOptions: { key: PolicyChoice; label: string; hint: string }[] = [
  { key: 'instant', label: 'Instant', hint: 'opens once you both answer' },
  { key: 'tonight', label: 'Tonight 9pm', hint: 'sealed until this evening' },
  { key: 'tomorrow', label: 'Tomorrow 9am', hint: 'sealed overnight' },
  { key: 'five_min', label: 'In 5 minutes', hint: 'a short tease' },
  { key: 'together', label: 'Together', hint: 'both must hold to open' },
];

export default function AskScreen() {
  const { questionId } = useLocalSearchParams<{ questionId?: string }>();
  const cards = useAppStore((s) => s.cards);
  const categories = useAppStore((s) => s.categories);
  const partnerName = useAppStore((s) => s.settings.partnerName);
  const ask = useAppStore((s) => s.ask);

  // A pair resolves to one card carrying both prompts, so it can only ever be
  // sent as a pair.
  const preset = useMemo(
    () => (questionId ? findCard(cards, questionId) : undefined),
    [cards, questionId]
  );

  const [customText, setCustomText] = useState('');
  const [customCategory, setCustomCategory] = useState<CategoryId>('relationship');
  const [choice, setChoice] = useState<PolicyChoice>('instant');
  const [sending, setSending] = useState(false);

  const categoryId = preset ? preset.categoryId : customCategory;
  const category = categories.find((c) => c.id === categoryId);
  const parts = preset ? preset.parts : [customText.trim()];
  const text = parts[0];

  async function sealAndSend() {
    if (!text || sending) return;
    setSending(true);
    const exchange = await ask({
      questionId: preset?.id ?? null,
      categoryId,
      text,
      isCustom: !preset,
      parts: parts.length > 1 ? parts : null,
      grenadeId: preset?.grenade?.id ?? null,
      revealPolicy: policyFrom(choice),
    });
    router.replace({ pathname: '/exchange/[exchangeId]/answer', params: { exchangeId: exchange.id } });
  }

  return (
    <PaperScreen edges={['left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} testID="ask-screen">
        <PlayingCard category={category} style={styles.card}>
          {preset ? (
            <PartsPreview parts={preset.parts} />
          ) : (
            <PaperField
              placeholder="Write your question…"
              value={customText}
              onChangeText={setCustomText}
              multiline
              numberOfLines={3}
              style={styles.customInput}
              testID="custom-question-input"
            />
          )}
        </PlayingCard>

        {preset?.grenade ? (
          <View style={styles.heavy} testID="grenade-notice">
            <Text style={[type.label, styles.heavyTitle]}>A heavy card</Text>
            <Text style={[type.small, styles.heavyCopy]}>
              You’ll both get a moment to prepare before this one opens, and either of you can
              pass — before answering or after.
            </Text>
          </View>
        ) : null}

        {!preset ? (
          <View style={styles.section}>
            <Text style={[type.label, styles.sectionTitle]}>File under</Text>
            <View style={styles.chipRow}>
              {categories.map((c) => {
                const active = customCategory === c.id;
                return (
                  <Pressable key={c.id} onPress={() => setCustomCategory(c.id)} testID={`pick-cat-${c.id}`}>
                    <View
                      style={[
                        styles.catChip,
                        { borderColor: categoryColor(c) },
                        active && { backgroundColor: categoryColor(c) },
                      ]}>
                      <Text style={[styles.catChipText, active && { color: colors.ink }]}>{c.label}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={[type.label, styles.sectionTitle]}>The reveal</Text>
          {policyOptions.map((opt) => {
            const active = choice === opt.key;
            return (
              <Pressable key={opt.key} onPress={() => setChoice(opt.key)} testID={`policy-${opt.key}`}>
                <View style={[styles.policy, active && styles.policyActive]}>
                  <Text style={[type.button, { color: active ? colors.card : colors.ink, fontSize: 15 }]}>
                    {opt.label}
                  </Text>
                  <Text style={[type.small, { color: active ? colors.card : colors.inkSoft, fontStyle: 'italic' }]}>
                    {opt.hint}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <InkButton
          label={`Send to ${partnerName}`}
          onPress={() => void sealAndSend()}
          disabled={!text}
          testID="seal-send"
        />
        <Text style={[type.small, styles.note]}>
          {parts.length > 1
            ? 'You’ll both answer the guess and the truth before anything opens.'
            : 'You’ll answer it too — neither of you peeks until the reveal.'}
        </Text>
      </ScrollView>
    </PaperScreen>
  );
}

// A pair shows both prompts on the one card it is: the guess first, then the
// question it is guessing at.
function PartsPreview({ parts }: { parts: string[] }) {
  if (parts.length === 1) return <QuestionText>{parts[0]}</QuestionText>;
  return (
    <View style={styles.parts}>
      {parts.map((part, i) => (
        <View key={i} style={styles.part}>
          <Text style={[type.label, styles.partLabel]}>
            {i + 1} of {parts.length} · {i === 0 ? 'the guess' : 'the truth'}
          </Text>
          <Text style={[type.title, styles.partText]}>{part}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.xl, gap: spacing.xl, paddingBottom: spacing.xxl },
  card: { minHeight: 210 },
  customInput: {
    minHeight: 110,
    backgroundColor: 'transparent',
    borderWidth: 0,
    fontFamily: 'PlayfairDisplay_700Bold',
    fontSize: 21,
    lineHeight: 30,
    textAlign: 'center',
  },
  parts: { gap: spacing.lg, alignSelf: 'stretch' },
  part: { gap: 4, alignItems: 'center' },
  partLabel: { color: colors.inkSoft, fontSize: 10 },
  partText: { color: colors.ink, fontSize: 18, lineHeight: 25, textAlign: 'center' },
  heavy: {
    gap: 4,
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: 'rgba(38,34,29,0.3)',
  },
  heavyTitle: { color: colors.ink },
  heavyCopy: { color: colors.inkSoft },
  section: { gap: spacing.sm },
  sectionTitle: { color: colors.inkSoft },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  catChip: {
    borderRadius: radii.chip,
    borderWidth: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  catChipText: { fontFamily: 'Lora_400Regular', fontSize: 13, color: colors.ink },
  policy: {
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: 'rgba(38,34,29,0.3)',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
  },
  policyActive: { backgroundColor: colors.charcoal, borderColor: colors.charcoal },
  note: { color: colors.inkSoft, textAlign: 'center', fontStyle: 'italic' },
});
