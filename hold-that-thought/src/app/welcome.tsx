import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GoogleG } from '@/components/Icons';
import { PaperScreen } from '@/components/PaperScreen';
import { RetroLogo } from '@/components/RetroLogo';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, type } from '@/theme/tokens';

function Diamond() {
  return <View style={styles.diamond} />;
}

// The sign-in gate. Reached whenever there is no session; `src/app/index.tsx`
// redirects here. Signing in is what dismisses it — there is no "skip".
export default function WelcomeScreen() {
  const signInWithGoogle = useAppStore((s) => s.signInWithGoogle);
  const continueAsGuest = useAppStore((s) => s.continueAsGuest);
  const authStatus = useAppStore((s) => s.authStatus);
  const authError = useAppStore((s) => s.authError);
  const googleConfigured = useAppStore((s) => s.googleConfigured);

  const busy = authStatus === 'signing_in';

  return (
    <PaperScreen edges={['top', 'left', 'right', 'bottom']} tone="pink">
      <ScrollView contentContainerStyle={styles.container} testID="welcome-screen">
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
          <Pressable
            testID="google-sign-in"
            accessibilityRole="button"
            accessibilityState={{ disabled: busy || !googleConfigured }}
            accessibilityLabel="Continue with Google"
            disabled={busy || !googleConfigured}
            onPress={() => void signInWithGoogle()}>
            <View style={[styles.google, (busy || !googleConfigured) && styles.dimmed]}>
              {busy ? (
                <ActivityIndicator color={colors.ink} testID="sign-in-spinner" />
              ) : (
                <>
                  <GoogleG size={20} />
                  <Text style={[type.button, styles.googleText]}>Continue with Google</Text>
                </>
              )}
            </View>
          </Pressable>

          {!googleConfigured && (
            <Text style={[type.small, styles.note]} testID="google-not-configured">
              Google sign-in needs an OAuth client ID — see .env.example. Until then, carry on as a
              guest; everything stays on this device.
            </Text>
          )}

          {authError && (
            <Text style={[type.small, styles.error]} testID="auth-error">
              {authError}
            </Text>
          )}

          <View style={styles.dividerRow}>
            <View style={styles.rule} />
            <Text style={[type.label, styles.dividerText]}>or</Text>
            <View style={styles.rule} />
          </View>

          <Pressable
            testID="continue-as-guest"
            accessibilityRole="button"
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={() => void continueAsGuest()}>
            <View style={[styles.outline, busy && styles.dimmed]}>
              <Text style={[type.button, styles.outlineText]}>Continue as a guest</Text>
            </View>
          </Pressable>

          <Text style={[type.small, styles.note]}>
            An account is what will let you and your partner answer from your own phones. Guest mode
            keeps everything on this device.
          </Text>
        </View>
      </ScrollView>
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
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
  buttons: { gap: spacing.md, marginTop: spacing.xxl },
  google: {
    backgroundColor: colors.card,
    borderRadius: radii.button,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    minHeight: 54,
    shadowColor: colors.ink,
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  googleText: { color: colors.ink },
  dimmed: { opacity: 0.55 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginVertical: spacing.xs },
  rule: { flex: 1, height: 1, backgroundColor: colors.charcoal, opacity: 0.3 },
  dividerText: { color: colors.charcoal, opacity: 0.7, fontSize: 11 },
  outline: {
    borderWidth: 2,
    borderColor: colors.charcoal,
    borderRadius: radii.button,
    paddingVertical: 13,
    alignItems: 'center',
  },
  outlineText: { color: colors.charcoal },
  note: { color: colors.ink, textAlign: 'center', fontStyle: 'italic', opacity: 0.75, marginTop: spacing.xs },
  error: {
    color: colors.stamp,
    textAlign: 'center',
    backgroundColor: 'rgba(248,243,231,0.75)',
    borderRadius: radii.card,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
});
