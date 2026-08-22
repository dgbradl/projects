import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomBar } from '@/components/BottomBar';
import { Heart, Sparkle } from '@/components/Icons';
import { InkButton } from '@/components/InkButton';
import { PaperScreen } from '@/components/PaperScreen';
import { initialsOf } from '@/auth/user';
import { timelineKindOf } from '@/domain/exchangeMachine';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, type } from '@/theme/tokens';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning,';
  if (h < 18) return 'Good afternoon,';
  return 'Good evening,';
}

interface StatusRowProps {
  title: string;
  subtitle: string;
  count: number;
  bg: string;
  badgeBg: string;
  badgeColor: string;
  onPress: () => void;
  testID: string;
}

// Stacked-paper status card: script title + count badge, caps subtitle, chevron.
function StatusRow({ title, subtitle, count, bg, badgeBg, badgeColor, onPress, testID }: StatusRowProps) {
  return (
    <Pressable onPress={onPress} testID={testID}>
      <View style={styles.rowWrap}>
        <View style={[styles.rowSheet, { backgroundColor: bg }]} />
        <View style={[styles.row, { backgroundColor: bg }]}>
          <View style={styles.rowText}>
            <View style={styles.rowTitleLine}>
              <Text style={[type.scriptSmall, styles.rowTitle]}>{title}</Text>
              <View style={[styles.badge, { backgroundColor: badgeBg }]}>
                <Text style={[styles.badgeText, { color: badgeColor }]}>{count}</Text>
              </View>
            </View>
            <Text style={[type.label, styles.rowSubtitle]}>{subtitle}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const exchanges = useAppStore((s) => s.exchanges);
  const partnerName = useAppStore((s) => s.settings.partnerName);
  const user = useAppStore((s) => s.user);
  const myId = useAppStore((s) => s.myId);
  const now = useAppStore((s) => s.now);

  const counts = useMemo(() => {
    const kinds = exchanges.map((e) => timelineKindOf(e, now, myId));
    return {
      yourTurn: kinds.filter((k) => k === 'awaiting_you' || k === 'ready').length,
      inProgress: kinds.filter((k) => k === 'awaiting_partner' || k === 'locked').length,
      revealed: kinds.filter((k) => k === 'revealed').length,
    };
  }, [exchanges, now, myId]);

  // No session: the root layout is already redirecting to /welcome. Render
  // nothing rather than a Redirect so the two guards can't race.
  if (!user) return null;

  return (
    <PaperScreen edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} testID="home-screen">
        <View style={styles.header}>
          <Text style={[type.script, styles.greeting]}>{greeting()}</Text>
          <Text style={[type.script, styles.greeting]}>Lovebirds.</Text>
          <View style={styles.avatars}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initialsOf(user)}</Text>
            </View>
            <View style={styles.dots} />
            <Heart size={16} color={colors.pinkDeep} />
            <View style={styles.dots} />
            <View style={[styles.avatar, { backgroundColor: colors.sage }]}>
              <Text style={styles.avatarText}>{partnerName.slice(0, 1).toUpperCase()}</Text>
            </View>
          </View>
        </View>

        <View style={styles.rows}>
          <StatusRow
            title="Your Turn"
            subtitle="New questions to answer"
            count={counts.yourTurn}
            bg={colors.card}
            badgeBg={colors.pink}
            badgeColor={colors.ink}
            onPress={() => router.push('/timeline')}
            testID="row-your-turn"
          />
          <StatusRow
            title="In Progress"
            subtitle="Waiting for each other"
            count={counts.inProgress}
            bg={colors.sage}
            badgeBg={colors.charcoal}
            badgeColor={colors.card}
            onPress={() => router.push('/timeline')}
            testID="row-in-progress"
          />
          <StatusRow
            title="Revealed"
            subtitle="Answers you’ve unlocked"
            count={counts.revealed}
            bg={colors.sageLight}
            badgeBg={colors.charcoal}
            badgeColor={colors.card}
            onPress={() => router.push('/timeline')}
            testID="row-revealed"
          />
        </View>

        <InkButton label="Browse Questions" onPress={() => router.push('/browse')} testID="browse-button" />

        <View style={styles.sparkles}>
          <Sparkle size={10} color="rgba(38,34,29,0.35)" />
          <Sparkle size={16} color="rgba(38,34,29,0.45)" />
          <Sparkle size={10} color="rgba(38,34,29,0.35)" />
        </View>
      </ScrollView>
      <BottomBar />
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.xl, gap: spacing.xl, paddingBottom: spacing.xl, flexGrow: 1 },
  header: { alignItems: 'center', gap: 0, marginTop: spacing.md },
  greeting: { color: colors.ink, textAlign: 'center', lineHeight: 42 },
  avatars: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.pink,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.card,
  },
  avatarText: { fontFamily: 'Oswald_500Medium', fontSize: 13, color: colors.ink, textTransform: 'uppercase' },
  dots: {
    width: 22,
    borderBottomWidth: 2,
    borderStyle: 'dotted',
    borderColor: colors.inkSoft,
  },
  rows: { gap: spacing.lg },
  rowWrap: {},
  rowSheet: {
    position: 'absolute',
    top: 4,
    left: 6,
    right: -4,
    bottom: -4,
    borderRadius: radii.card,
    opacity: 0.55,
    transform: [{ rotate: '1.2deg' }],
  },
  row: {
    borderRadius: radii.card,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: colors.ink,
    shadowOpacity: 0.15,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  rowText: { flex: 1, gap: 2 },
  rowTitleLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rowTitle: { color: colors.ink },
  rowSubtitle: { color: colors.inkSoft, fontSize: 10 },
  badge: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: { fontFamily: 'Oswald_500Medium', fontSize: 13 },
  chevron: { fontSize: 30, color: colors.ink, marginLeft: spacing.md, marginTop: -4 },
  sparkles: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.md, marginTop: 'auto' },
});
