import { Alert, Platform, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { InkButton } from '@/components/InkButton';
import { PaperField } from '@/components/PaperField';
import { PaperScreen } from '@/components/PaperScreen';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, type } from '@/theme/tokens';

export default function SettingsScreen() {
  const settings = useAppStore((s) => s.settings);
  const packs = useAppStore((s) => s.packs);
  const setPartnerName = useAppStore((s) => s.setPartnerName);
  const setImpatientMode = useAppStore((s) => s.setImpatientMode);
  const resetAll = useAppStore((s) => s.resetAll);

  function confirmReset() {
    if (Platform.OS === 'web') {
      if (window.confirm('Erase every question and answer?')) void resetAll();
      return;
    }
    Alert.alert('Start over?', 'This erases every question and answer.', [
      { text: 'Keep everything', style: 'cancel' },
      { text: 'Erase', style: 'destructive', onPress: () => void resetAll() },
    ]);
  }

  return (
    <PaperScreen edges={['left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} testID="settings-screen">
        <View style={styles.section}>
          <Text style={[type.label, styles.sectionTitle]}>Your partner’s name</Text>
          <PaperField
            defaultValue={settings.partnerName}
            onEndEditing={(e) => void setPartnerName(e.nativeEvent.text)}
            onBlur={undefined}
            placeholder="Alex"
            testID="partner-name-input"
          />
          <Text style={[type.small, styles.hint]}>
            In this prototype your partner is simulated — their answers arrive on their own schedule.
          </Text>
        </View>

        <View style={styles.section}>
          <View style={styles.switchRow}>
            <View style={styles.switchCopy}>
              <Text style={[type.label, styles.sectionTitle]}>Impatient mode</Text>
              <Text style={[type.small, styles.hint]}>Partner answers in seconds instead of minutes.</Text>
            </View>
            <Switch
              value={settings.impatientMode}
              onValueChange={(v) => void setImpatientMode(v)}
              trackColor={{ true: colors.tealDeep, false: colors.paperDeep }}
              testID="impatient-switch"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[type.label, styles.sectionTitle]}>Question decks</Text>
          {packs.map((p) => (
            <View key={p.id} style={styles.packRow}>
              <View style={styles.packCopy}>
                <Text style={[type.body, { color: colors.ink }]}>{p.title}</Text>
                <Text style={[type.small, styles.hint]}>{p.description}</Text>
              </View>
              <Text style={[type.label, styles.packCount]}>{p.questions.length}</Text>
            </View>
          ))}
          <Text style={[type.small, styles.hint]}>More decks will be available in the shop, someday.</Text>
        </View>

        <InkButton label="Erase all data" color={colors.stamp} variant="outline" onPress={confirmReset} testID="reset-data" />
      </ScrollView>
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.xl, gap: spacing.xxl, paddingBottom: spacing.xxl },
  section: { gap: spacing.sm },
  sectionTitle: { color: colors.inkFaded },
  hint: { color: colors.inkFaded, fontStyle: 'italic' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  switchCopy: { flex: 1, gap: spacing.xs },
  packRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.linen,
    borderWidth: 1.5,
    borderColor: colors.paperDeep,
    borderRadius: radii.button,
    padding: spacing.md,
  },
  packCopy: { flex: 1, gap: 2 },
  packCount: { color: colors.inkFaded },
});
