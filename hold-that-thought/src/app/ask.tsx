import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CategoryChip } from '@/components/CategoryChip';
import { InkButton } from '@/components/InkButton';
import { PaperField } from '@/components/PaperField';
import { PaperScreen } from '@/components/PaperScreen';
import { PlayingCard, QuestionText } from '@/components/PlayingCard';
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
  const packs = useAppStore((s) => s.packs);
  const categories = useAppStore((s) => s.categories);
  const partnerName = useAppStore((s) => s.settings.partnerName);
  const ask = useAppStore((s) => s.ask);

  const preset = useMemo(
    () => (questionId ? packs.flatMap((p) => p.questions).find((q) => q.id === questionId) : undefined),
    [packs, questionId]
  );

  const [customText, setCustomText] = useState('');
  const [customCategory, setCustomCategory] = useState<CategoryId>('relationship');
  const [choice, setChoice] = useState<PolicyChoice>('instant');
  const [sending, setSending] = useState(false);

  const categoryId = preset ? preset.categoryId : customCategory;
  const category = categories.find((c) => c.id === categoryId);
  const text = preset ? preset.text : customText.trim();

  async function sealAndSend() {
    if (!text || sending) return;
    setSending(true);
    const exchange = await ask({
      questionId: preset?.id ?? null,
      categoryId,
      text,
      isCustom: !preset,
      revealPolicy: policyFrom(choice),
    });
    router.replace({ pathname: '/exchange/[exchangeId]/answer', params: { exchangeId: exchange.id } });
  }

  return (
    <PaperScreen edges={['left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} testID="ask-screen">
        <PlayingCard category={category} style={styles.card}>
          {preset ? (
            <QuestionText>{preset.text}</QuestionText>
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

        {!preset ? (
          <View style={styles.section}>
            <Text style={[type.label, styles.sectionTitle]}>File under</Text>
            <View style={styles.chipRow}>
              {categories.map((c) => (
                <Pressable key={c.id} onPress={() => setCustomCategory(c.id)} testID={`pick-cat-${c.id}`}>
                  <View style={[styles.chipWrap, customCategory === c.id && styles.chipActive]}>
                    <CategoryChip category={c} />
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={[type.label, styles.sectionTitle]}>The reveal</Text>
          {policyOptions.map((opt) => (
            <Pressable key={opt.key} onPress={() => setChoice(opt.key)} testID={`policy-${opt.key}`}>
              <View style={[styles.stamp, choice === opt.key && styles.stampActive]}>
                <Text style={[type.label, { color: choice === opt.key ? colors.linen : colors.stamp }]}>
                  {opt.label}
                </Text>
                <Text
                  style={[
                    type.small,
                    { color: choice === opt.key ? colors.linen : colors.inkFaded, fontStyle: 'italic' },
                  ]}>
                  {opt.hint}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>

        <InkButton
          label={`Seal & send to ${partnerName}`}
          onPress={() => void sealAndSend()}
          disabled={!text}
          color={colors.stamp}
          testID="seal-send"
        />
        <Text style={[type.small, styles.note]}>You’ll answer it too — neither of you peeks until the reveal.</Text>
      </ScrollView>
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.xl, gap: spacing.xl, paddingBottom: spacing.xxl },
  card: { minHeight: 200 },
  customInput: { minHeight: 110, backgroundColor: 'transparent', borderWidth: 0, ...type.question, textAlign: 'center' },
  section: { gap: spacing.sm },
  sectionTitle: { color: colors.inkFaded },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chipWrap: { opacity: 0.55, borderRadius: radii.chip },
  chipActive: { opacity: 1, transform: [{ scale: 1.06 }] },
  stamp: {
    borderWidth: 2,
    borderColor: colors.stamp,
    borderRadius: radii.button,
    borderStyle: 'dashed',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.linen,
  },
  stampActive: { backgroundColor: colors.stamp, borderStyle: 'solid' },
  note: { color: colors.inkFaded, textAlign: 'center', fontStyle: 'italic' },
});
