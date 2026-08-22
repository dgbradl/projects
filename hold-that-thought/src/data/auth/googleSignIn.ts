import * as AuthSession from 'expo-auth-session';
import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';

import {
  GOOGLE_DISCOVERY,
  GOOGLE_SCOPES,
  REDIRECT_PATH,
  flowFor,
  googleClientId,
  nativeRedirectUri,
} from '@/auth/googleConfig';
import { decodeIdToken, verifyIdTokenClaims, type GoogleIdTokenClaims } from '@/auth/idToken';
import { SignInCancelledError } from '@/data/repositories';

// On web this closes the popup and hands the redirect back to the opener.
// Must run at module scope, before any prompt is started.
WebBrowser.maybeCompleteAuthSession();

function randomNonce(): Promise<string> {
  return Crypto.getRandomBytesAsync(16).then((bytes) =>
    Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  );
}

/** Narrow an AuthSessionResult to its success params, or throw something useful. */
function paramsOrThrow(result: AuthSession.AuthSessionResult): Record<string, string> {
  if (result.type === 'success') return result.params;
  if (result.type === 'cancel' || result.type === 'dismiss') throw new SignInCancelledError();
  if (result.type === 'error') {
    throw new Error(result.error?.message ?? result.errorCode ?? 'Google sign-in failed.');
  }
  // 'locked' means another prompt is already open; 'opened' only occurs on web
  // redirect flows where this promise never settles normally.
  throw new Error(`Google sign-in did not complete (${result.type}).`);
}

export function googleRedirectUri(): string {
  const native = nativeRedirectUri();
  return AuthSession.makeRedirectUri({
    scheme: 'holdthatthought',
    path: REDIRECT_PATH,
    // `native` wins on iOS/Android and is ignored on web.
    ...(native ? { native } : {}),
  });
}

/**
 * Opens Google's consent screen and returns the verified identity claims.
 * Throws SignInCancelledError if the user backs out.
 */
export async function promptGoogleSignIn(): Promise<GoogleIdTokenClaims> {
  const clientId = googleClientId();
  if (!clientId) {
    throw new Error('Google sign-in is not configured for this platform. See .env.example.');
  }

  const redirectUri = googleRedirectUri();

  if (flowFor() === 'implicit_id_token') {
    // Web: ask Google for the identity token directly. A Web application
    // client cannot do a PKCE code exchange without a client secret.
    const nonce = await randomNonce();
    const request = new AuthSession.AuthRequest({
      clientId,
      redirectUri,
      scopes: GOOGLE_SCOPES,
      responseType: AuthSession.ResponseType.IdToken,
      usePKCE: false,
      extraParams: { nonce },
    });
    const params = paramsOrThrow(await request.promptAsync(GOOGLE_DISCOVERY));
    const idToken = params.id_token;
    if (!idToken) throw new Error('Google did not return an id_token.');

    const claims = decodeIdToken(idToken);
    verifyIdTokenClaims(claims, { clientId, nonce });
    return claims;
  }

  // Native: authorization code + PKCE. The one-time code plus the code verifier
  // is what protects this exchange, so there is no nonce to check.
  const request = new AuthSession.AuthRequest({
    clientId,
    redirectUri,
    scopes: GOOGLE_SCOPES,
    responseType: AuthSession.ResponseType.Code,
    usePKCE: true,
  });
  const params = paramsOrThrow(await request.promptAsync(GOOGLE_DISCOVERY));
  const code = params.code;
  if (!code) throw new Error('Google did not return an authorization code.');

  const token = await AuthSession.exchangeCodeAsync(
    {
      clientId,
      code,
      redirectUri,
      extraParams: request.codeVerifier ? { code_verifier: request.codeVerifier } : undefined,
    },
    GOOGLE_DISCOVERY
  );
  if (!token.idToken) throw new Error('Google did not return an id_token.');

  const claims = decodeIdToken(token.idToken);
  verifyIdTokenClaims(claims, { clientId });
  return claims;
}
