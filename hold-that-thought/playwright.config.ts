import { defineConfig, devices } from '@playwright/test';

// E2E runs against Expo web (react-native-web). Web screenshots are layout
// truth; motion/haptics are verified on-device in Expo Go.
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  retries: 0,
  workers: 1, // single tab: AsyncStorage-web (localStorage) races across tabs
  use: {
    baseURL: 'http://localhost:8081',
    viewport: { width: 390, height: 844 }, // iPhone-ish portrait
    ...(process.env.PW_EXECUTABLE ? { launchOptions: { executablePath: process.env.PW_EXECUTABLE } } : {}),
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } } }],
  webServer: {
    // Pin the suite to the local AsyncStorage + mock-partner stack it is built
    // to drive. Without this, a developer who has real Firebase credentials in
    // .env.local boots the app onto the Firestore stack, where there is no
    // simulated partner to answer and every flow test fails.
    env: { ...process.env, EXPO_PUBLIC_FORCE_LOCAL_STACK: '1' },
    command: 'npx expo start --web --port 8081',
    url: 'http://localhost:8081',
    reuseExistingServer: true,
    timeout: 180_000, // Metro's first web bundle is slow
  },
});
