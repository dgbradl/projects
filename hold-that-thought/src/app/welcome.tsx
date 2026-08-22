import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RetroLogo } from '@/components/RetroLogo';
import { PaperScreen } from '@/components/PaperScreen';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, type } from '@/theme/tokens';

function Diamond() {
  return <View style={styles.diamond} />;
}

export default function WelcomeScreen() {
  const setWelcomed = useAppStore((s) => s.setWelcomed);

  async function enter() {
    await setWelcomed(true);
    router.replace('/');
  }

  return (
    <PaperScreen edges={['top', 'left', 'right', 'bottom']} tone="pink">
      <View style={styles.container} testID="welcome-screen">
        <View style={styles.logoBlock}>
          <RetroLogo />

          <View style={styles.tagline}>
            <Text style={[type.body, styles.taglineSoft]}>Questions for</Text>
            <Text style={[type.labelBig, styles.taglineStrong]}>Curious Minds</Text>
            <View style={styles.andRow}>
              <Diamond />
              <Text style={[type.body, styles.taglineSoft]}>and</Text>
              <Diamond />
            </View>
            <Text style={[type.labelBig, styles.taglineStrong]}>Stronger Connections</Text>
          </View>
        </View>

        <View style={styles.buttons}>
          <Pressable testID="create-account" accessibilityRole="button" onPress={() => void enter()}>
            <View style={styles.solid}>
              <Text style={[type.button, styles.solidText]}>Create Account</Text>
            </View>
          </Pressable>
          <Pressable testID="log-in" accessibilityRole="button" onPress={() => void enter()}>
            <View style={styles.outline}>
              <Text style={[type.button, styles.outlineText]}>Log In</Text>
            </View>
          </Pressable>
          <Text style={[type.small, styles.note]}>
            Accounts arrive with partner sync — for now, both doors lead inside.
          </Text>
        </View>
      </View>
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.xl,
    justifyContent: 'space-between',
    paddingTop: spacing.xxl * 2,
    paddingBottom: spacing.xxl,
  },
  logoBlock: { gap: spacing.xxl },
  tagline: { alignItems: 'center', gap: spacing.xs, marginTop: spacing.lg },
  taglineSoft: { color: colors.ink, fontStyle: 'italic', opacity: 0.85 },
  taglineStrong: { color: colors.charcoal },
  andRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginVertical: 2 },
  diamond: { width: 7, height: 7, backgroundColor: colors.charcoal, transform: [{ rotate: '45deg' }] },
  buttons: { gap: spacing.md },
  solid: {
    backgroundColor: colors.charcoal,
    borderRadius: radii.button,
    paddingVertical: 15,
    alignItems: 'center',
  },
  solidText: { color: colors.card },
  outline: {
    borderWidth: 2,
    borderColor: colors.charcoal,
    borderRadius: radii.button,
    paddingVertical: 13,
    alignItems: 'center',
  },
  outlineText: { color: colors.charcoal },
  note: { color: colors.ink, textAlign: 'center', fontStyle: 'italic', opacity: 0.7, marginTop: spacing.sm },
});
