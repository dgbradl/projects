import Constants from 'expo-constants';
import { Platform } from 'react-native';

// OAuth client IDs come from env (EXPO_PUBLIC_* is inlined into the bundle at
// build time by Expo's babel plugin). They are not secrets — a public OAuth
// client ID is designed to ship in a client — but they differ per environment,
// so they stay out of git and live in `.env.local`. See `.env.example`.
//
// Google issues a DIFFERENT client ID per platform and they are not
// interchangeable: the iOS/Android ones are "installed app" clients that use a
// custom URL scheme and PKCE, the web one is a "Web application" client
// restricted to registered http(s) origins.

const IOS = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID_IOS ?? '';
const ANDROID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID_ANDROID ?? '';
const WEB = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID_WEB ?? '';

/** Placeholder values from `.env.example` must not count as configured. */
function clean(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('your-') || trimmed.includes('REPLACE_ME')) return '';
  return trimmed;
}

export function googleClientId(platform: string = Platform.OS): string | null {
  const byPlatform = platform === 'ios' ? IOS : platform === 'android' ? ANDROID : WEB;
  return clean(byPlatform) || null;
}

export function isGoogleAuthConfigured(platform: string = Platform.OS): boolean {
  return googleClientId(platform) !== null;
}

/**
 * Native "installed app" clients cannot keep a secret, so Google lets them
 * exchange an authorization code using PKCE alone. Web application clients
 * require a client secret for that exchange — which we cannot ship — so the web
 * build asks for an `id_token` directly instead. We only need identity here,
 * never a Google API access token, so both paths give us everything we use.
 */
export function flowFor(platform: string = Platform.OS): 'implicit_id_token' | 'code_pkce' {
  return platform === 'ios' || platform === 'android' ? 'code_pkce' : 'implicit_id_token';
}

export const GOOGLE_DISCOVERY = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
  userInfoEndpoint: 'https://openidconnect.googleapis.com/v1/userinfo',
} as const;

export const GOOGLE_SCOPES = ['openid', 'profile', 'email'];

/** Path segment appended to the app's scheme for the OAuth redirect (web). */
export const REDIRECT_PATH = 'auth/google';

/**
 * Google's installed-app clients key their redirect off the app's own
 * bundle identifier (iOS) or package name (Android) — `<app-id>:/oauthredirect`
 * — which is why both must be declared in app.json. Returns null on web, where
 * the redirect is an https origin derived from window.location instead.
 */
export function nativeRedirectUri(platform: string = Platform.OS): string | null {
  const config = Constants.expoConfig;
  const applicationId =
    platform === 'ios'
      ? config?.ios?.bundleIdentifier
      : platform === 'android'
        ? config?.android?.package
        : null;
  return applicationId ? `${applicationId}:/oauthredirect` : null;
}
