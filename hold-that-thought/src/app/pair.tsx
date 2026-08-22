import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { InkButton } from '@/components/InkButton';
import { Sparkle } from '@/components/Icons';
import { PaperField } from '@/components/PaperField';
import { PaperScreen } from '@/components/PaperScreen';
import { INVITE_CODE_LENGTH, isWellFormedInviteCode, normalizeInviteCode } from '@/domain/inviteCode';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, type } from '@/theme/tokens';

type Tab = 'invite' | 'join';

// The pairing gate. Sits between signing in and using the app, the same way the
// welcome screen sits in front of signing in: an exchange needs two people, so
// there is nothing to show until there are two.
export default function PairScreen() {
  const createInvite = useAppStore((s) => s.createInvite);
  const redeemInvite = useAppStore((s) => s.redeemInvite);
  const pairError = useAppStore((s) => s.pairError);
  const clearPairError = useAppStore((s) => s.clearPairError);
  const partnerName = useAppStore((s) => s.settings.partnerName);

  const [tab, setTab] = useState<Tab>('invite');
  const [code, setCode] = useState<string | null>(null);
  const [entered, setEntered] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // Mint a code as soon as the screen opens, so the common case — "send this to
  // your partner" — needs no button press at all. The spinner is driven by the
  // absence of a code rather than by a busy flag, which keeps this effect free
  // of a synchronous setState.
  useEffect(() => {
    if (tab !== 'invite' || code) return;
    let alive = true;
    void (async () => {
      try {
        const minted = await createInvite();
        if (alive) setCode(minted);
      } catch {
        // pairError already carries the message
      }
    })();
    return () => {
      alive = false;
    };
  }, [tab, code, createInvite]);

  // Explicit re-roll, from a press rather than a render.
  async function regenerate() {
    setBusy(true);
    try {
      setCode(await createInvite());
      setCopied(false);
    } catch {
      // pairError already carries the message
    } finally {
      setBusy(false);
    }
  }

  async function join() {
    setBusy(true);
    try {
      await redeemInvite(entered);
      // On success the couple listener fires and the gate lifts on its own.
    } catch {
      // pairError already carries the message
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (!code) return;
    const message = `Join me on Hold That Thought — my code is ${code}`;
    try {
      await Share.share({ message });
    } catch {
      await Clipboard.setStringAsync(code);
      setCopied(true);
    }
  }

  const canJoin = isWellFormedInviteCode(entered) && !busy;

  return (
    <PaperScreen edges={['top', 'left', 'right', 'bottom']} tone="sage">
      <ScrollView contentContainerStyle={styles.container} testID="pair-screen">
        <View style={styles.headingRow}>
          <Sparkle size={14} color="rgba(38,34,29,0.5)" />
          <Text style={[type.script, styles.heading]}>Just the two of you</Text>
          <Sparkle size={14} color="rgba(38,34,29,0.5)" />
        </View>
        <Text style={[type.body, styles.lede]}>
          One of you shares a code, the other types it in. After that every question and answer is
          between you two.
        </Text>

        <View style={styles.tabs}>
          {(['invite', 'join'] as Tab[]).map((t) => (
            <Pressable
              key={t}
              testID={`pair-tab-${t}`}
              accessibilityRole="button"
              accessibilityState={{ selected: tab === t }}
              onPress={() => {
                setTab(t);
                clearPairError();
              }}
              style={[styles.tab, tab === t && styles.tabActive]}>
              <Text style={[type.button, tab === t ? styles.tabTextActive : styles.tabText]}>
                {t === 'invite' ? 'Share a code' : 'I have a code'}
              </Text>
            </Pressable>
          ))}
        </View>

        {tab === 'invite' ? (
          <View style={styles.panel}>
            {code ? (
              <>
                <Text style={[type.label, styles.panelLabel]}>Your code</Text>
                <Pressable
                  testID="invite-code"
                  accessibilityRole="button"
                  accessibilityLabel={`Invite code ${code.split('').join(' ')}. Tap to copy.`}
                  onPress={() => {
                    void Clipboard.setStringAsync(code);
                    setCopied(true);
                  }}>
                  <Text style={styles.code}>{code}</Text>
                </Pressable>
                <Text style={[type.small, styles.hint]}>
                  {copied ? 'Copied.' : 'Tap to copy. It works once, and expires in a day.'}
                </Text>
                <InkButton label={`Send it to ${partnerName}`} onPress={() => void share()} />
                <Pressable onPress={() => void regenerate()} disabled={busy}>
                  <Text style={[type.small, styles.subtle]}>Get a different code</Text>
                </Pressable>
              </>
            ) : (
              <ActivityIndicator color={colors.ink} testID="invite-spinner" />
            )}
          </View>
        ) : (
          <View style={styles.panel}>
            <Text style={[type.label, styles.panelLabel]}>Their code</Text>
            <PaperField
              testID="join-code-input"
              value={entered}
              onChangeText={(t) => {
                setEntered(normalizeInviteCode(t).slice(0, INVITE_CODE_LENGTH));
                clearPairError();
              }}
              placeholder="8 characters"
              autoCapitalize="characters"
              autoCorrect={false}
            />
            <InkButton
              label={busy ? 'Pairing…' : 'Pair us up'}
              onPress={() => void join()}
              disabled={!canJoin}
              testID="join-submit"
            />
          </View>
        )}

        {pairError ? (
          <Text style={[type.small, styles.error]} testID="pair-error">
            {pairError}
          </Text>
        ) : null}
      </ScrollView>
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.xl, gap: spacing.lg, flexGrow: 1, justifyContent: 'center' },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  heading: { color: colors.ink, textAlign: 'center' },
  lede: { color: colors.inkSoft, textAlign: 'center', maxWidth: 340, alignSelf: 'center' },
  tabs: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'center' },
  tab: { paddingVertical: spacing.sm, paddingHorizontal: spacing.lg, borderRadius: radii.chip, borderWidth: 1, borderColor: 'rgba(38,34,29,0.18)' },
  tabActive: { backgroundColor: colors.charcoal, borderColor: 'transparent' },
  tabText: { color: colors.ink },
  tabTextActive: { color: colors.card },
  panel: { backgroundColor: colors.card, borderRadius: radii.card, padding: spacing.xl, gap: spacing.md, alignItems: 'center' },
  panelLabel: { color: colors.inkSoft },
  code: { fontFamily: 'Oswald_500Medium', fontSize: 34, letterSpacing: 6, color: colors.ink, textAlign: 'center' },
  hint: { color: colors.inkSoft, textAlign: 'center' },
  subtle: { color: colors.inkSoft, textDecorationLine: 'underline' },
  error: { color: colors.stamp, textAlign: 'center' },
});
