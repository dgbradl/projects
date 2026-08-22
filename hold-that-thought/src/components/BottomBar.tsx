import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '@/theme/tokens';

import { CardsIcon, Heart, HomeIcon, PersonIcon, PlusIcon } from './Icons';

// Black rounded nav bar from the design file: home · decks · (+) · heart · profile.
export function BottomBar() {
  const pathname = usePathname();

  const tint = (active: boolean) => (active ? colors.pink : colors.card);

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <View style={styles.bar}>
        <Pressable testID="nav-home" accessibilityRole="button" style={styles.item} onPress={() => router.navigate('/')}>
          <HomeIcon color={tint(pathname === '/')} />
        </Pressable>
        <Pressable testID="nav-browse" accessibilityRole="button" style={styles.item} onPress={() => router.navigate('/browse')}>
          <CardsIcon color={tint(pathname.startsWith('/browse'))} />
        </Pressable>
        <Pressable testID="ask-own-button" accessibilityRole="button" style={styles.plus} onPress={() => router.push('/ask')}>
          <PlusIcon color={colors.charcoal} />
        </Pressable>
        <Pressable testID="nav-timeline" accessibilityRole="button" style={styles.item} onPress={() => router.navigate('/timeline')}>
          <Heart color={tint(pathname.startsWith('/timeline'))} />
        </Pressable>
        <Pressable testID="nav-settings" accessibilityRole="button" style={styles.item} onPress={() => router.navigate('/settings')}>
          <PersonIcon color={tint(pathname.startsWith('/settings'))} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  bar: {
    backgroundColor: colors.charcoal,
    borderRadius: radii.nav,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  item: { padding: spacing.sm },
  plus: {
    backgroundColor: colors.card,
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
