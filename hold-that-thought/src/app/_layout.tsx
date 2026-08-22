import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { AppState, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { getRepos, useAppStore } from '@/store/useAppStore';
import { useAppFonts } from '@/theme/fonts';
import { colors, fonts } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const fontsLoaded = useAppFonts();
  const hydrated = useAppStore((s) => s.hydrated);
  const init = useAppStore((s) => s.init);
  const user = useAppStore((s) => s.user);
  const couple = useAppStore((s) => s.couple);
  const mode = useAppStore((s) => s.mode);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    void init();
  }, [init]);

  // When the app comes back to the foreground, let the mock partner catch up
  // ("Alex answered while you were away").
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      // No-op with a real partner: Firestore pushes their answer as it lands.
      if (state === 'active') void getRepos().partner.materialize?.();
    });
    return () => sub.remove();
  }, []);

  const ready = fontsLoaded && hydrated;

  // Gates for every route, not just "/" — deep links to /timeline or /settings
  // have to land on the right gate too. Two of them, in order: sign in, then
  // pair. Pairing only applies when there is a real partner to pair WITH; on the
  // local stack the simulated partner is always there.
  const onWelcome = segments[0] === 'welcome';
  const onPair = segments[0] === 'pair';
  const needsPairing = mode === 'firebase' && !!user && !couple;
  useEffect(() => {
    if (!ready) return;
    if (!user) {
      if (!onWelcome) router.replace('/welcome');
      return;
    }
    if (needsPairing) {
      if (!onPair) router.replace('/pair');
      return;
    }
    if (onWelcome || onPair) router.replace('/');
  }, [ready, user, needsPairing, onWelcome, onPair, router]);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* marker for e2e tests: fonts + store hydration complete */}
      <View testID="app-ready" collapsable={false} style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.cream },
            headerTintColor: colors.ink,
            headerTitleStyle: { fontFamily: fonts.label },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.cream },
          }}>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
          <Stack.Screen name="browse/index" options={{ headerShown: false }} />
          <Stack.Screen name="browse/[categoryId]" options={{ title: 'DRAW A CARD' }} />
          <Stack.Screen name="ask" options={{ title: 'POSE A QUESTION', presentation: 'modal' }} />
          <Stack.Screen name="exchange/[exchangeId]/index" options={{ title: '' }} />
          <Stack.Screen name="exchange/[exchangeId]/answer" options={{ title: 'YOUR ANSWER' }} />
          <Stack.Screen name="exchange/[exchangeId]/reveal" options={{ title: '' }} />
          <Stack.Screen name="timeline" options={{ headerShown: false }} />
          <Stack.Screen name="settings" options={{ headerShown: false }} />
        </Stack>
      </View>
    </GestureHandlerRootView>
  );
}
