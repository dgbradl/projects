import { Image } from 'expo-image';
import { Alert, Platform, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { BottomBar } from '@/components/BottomBar';
import { Sparkle } from '@/components/Icons';
import { InkButton } from '@/components/InkButton';
import { PaperField } from '@/components/PaperField';
import { PaperScreen } from '@/components/PaperScreen';
import { initialsOf } from '@/auth/user';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, type } from '@/theme/tokens';

export default function SettingsScreen() {
  const settings = useAppStore((s) => s.settings);
  const packs = useAppStore((s) => s.packs);
  const setPartnerName = useAppStore((s) => s.setPartnerName);
  const setImpatientMode = useAppStore((s) => s.setImpatientMode);
  const setGrenadesEnabled = useAppStore((s) => s.setGrenadesEnabled);
  const resetAll = useAppStore((s) => s.resetAll);
  const user = useAppStore((s) => s.user);
  const signOut = useAppStore((s) => s.signOut);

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

  function confirmSignOut() {
    const message = 'Your questions and answers stay on this device.';
    if (Platform.OS === 'web') {
      if (window.confirm(`Sign out? ${message}`)) void signOut();
      return;
    }
    Alert.alert('Sign out?', message, [
      { text: 'Stay signed in', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ]);
  }

  return (
    <PaperScreen edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} testID="settings-screen">
        <View style={styles.headingRow}>
          <Sparkle size={14} color="rgba(38,34,29,0.5)" />
          <Text style={[type.script, styles.heading]}>You Two</Text>
          <Sparkle size={14} color="rgba(38,34,29,0.5)" />
        </View>

        {user && (
          <View style={styles.section} testID="account-section">
            <Text style={[type.label, styles.sectionTitle]}>Your account</Text>
            <View style={styles.accountRow}>
              {user.photoUrl ? (
                <Image source={{ uri: user.photoUrl }} style={styles.accountAvatar} contentFit="cover" />
              ) : (
                <View style={[styles.accountAvatar, styles.accountAvatarFallback]}>
                  <Text style={styles.accountInitials}>{initialsOf(user)}</Text>
                </View>
              )}
              <View style={styles.accountCopy}>
                <Text style={[type.body, { color: colors.ink }]} testID="account-name">
                  {user.name}
                </Text>
                <Text style={[type.small, styles.hint]} testID="account-detail">
                  {user.provider === 'google'
                    ? (user.email ?? 'Signed in with Google')
                    : 'Guest account — this device only'}
                </Text>
              </View>
            </View>
            <InkButton
              label="Sign out"
              color={colors.charcoal}
              variant="outline"
              onPress={confirmSignOut}
              testID="sign-out"
            />
          </View>
        )}

        <View style={styles.section}>
          <Text style={[type.label, styles.sectionTitle]}>Your partner’s name</Text>
          <PaperField
            defaultValue={settings.partnerName}
            onEndEditing={(e) => void setPartnerName(e.nativeEvent.text)}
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
              trackColor={{ true: colors.sageDeep, false: colors.paperDeep }}
              testID="impatient-switch"
            />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.switchRow}>
            <View style={styles.switchCopy}>
              <Text style={[type.label, styles.sectionTitle]}>The heavy cards</Text>
              <Text style={[type.small, styles.hint]}>
                Five questions whose answers can change something. They stay out of the decks
                until you both want them.
              </Text>
            </View>
            <Switch
              value={settings.grenadesEnabled}
              onValueChange={(v) => void setGrenadesEnabled(v)}
              trackColor={{ true: colors.sageDeep, false: colors.paperDeep }}
              testID="grenades-switch"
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

        <InkButton label="Erase all data" color={colors.charcoal} variant="outline" onPress={confirmReset} testID="reset-data" />
      </ScrollView>
      <BottomBar />
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.xl, gap: spacing.xl, paddingBottom: spacing.xl },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md, marginTop: spacing.sm },
  heading: { color: colors.ink, textAlign: 'center' },
  section: { gap: spacing.sm },
  sectionTitle: { color: colors.inkSoft },
  hint: { color: colors.inkSoft, fontStyle: 'italic' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  switchCopy: { flex: 1, gap: spacing.xs },
  packRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  accountAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.pink },
  accountAvatarFallback: { alignItems: 'center', justifyContent: 'center' },
  accountInitials: {
    fontFamily: 'Oswald_500Medium',
    fontSize: 15,
    color: colors.ink,
    textTransform: 'uppercase',
  },
  accountCopy: { flex: 1, gap: 2 },
  packCopy: { flex: 1, gap: 2 },
  packCount: { color: colors.inkSoft },
});
