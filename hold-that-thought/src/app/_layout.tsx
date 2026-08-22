import { Stack } from 'expo-router';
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

  useEffect(() => {
    void init();
  }, [init]);

  // When the app comes back to the foreground, let the mock partner catch up
  // ("Alex answered while you were away").
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void getRepos().partner.materialize();
    });
    return () => sub.remove();
  }, []);

  const ready = fontsLoaded && hydrated;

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
