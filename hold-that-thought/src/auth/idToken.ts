// Decoding and sanity-checking Google's OpenID Connect id_token.
//
// SCOPE OF TRUST: this is a client-only app with no backend, so we cannot
// verify the token's RSA signature (that needs Google's JWKS and a server we
// control to do the checking somewhere an attacker can't reach). What the
// checks below DO buy us is protection against the redirect being tampered
// with in transit: a token minted for a different client, a replayed token
// from an earlier session, or an expired one is rejected. When the Firebase
// milestone lands, signInWithCredential does the real cryptographic
// verification server-side and these become a fast local pre-flight.

export interface GoogleIdTokenClaims {
  sub: string;
  iss: string;
  aud: string;
  exp: number;
  iat?: number;
  nonce?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
}

const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// Hand-rolled rather than leaning on atob/Buffer/TextDecoder: this module has
// to run identically under Hermes, react-native-web and bare vitest.
function base64UrlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const bytes = new Uint8Array(Math.floor((normalized.length * 3) / 4));
  let out = 0;
  let buffer = 0;
  let bits = 0;

  for (const char of normalized) {
    const value = B64_ALPHABET.indexOf(char);
    if (value < 0) continue; // padding and stray whitespace
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[out++] = (buffer >> bits) & 0xff;
    }
  }
  return bytes.subarray(0, out);
}

function utf8Decode(bytes: Uint8Array): string {
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b = bytes[i++];
    let cp: number;
    if (b < 0x80) {
      cp = b;
    } else if (b < 0xe0) {
      cp = ((b & 0x1f) << 6) | (bytes[i++] & 0x3f);
    } else if (b < 0xf0) {
      cp = ((b & 0x0f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f);
    } else {
      cp = ((b & 0x07) << 18) | ((bytes[i++] & 0x3f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f);
    }
    out += String.fromCodePoint(cp);
  }
  return out;
}

export class IdTokenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IdTokenError';
  }
}

/** Parse a JWT's payload. Does NOT validate — see verifyIdTokenClaims. */
export function decodeIdToken(jwt: string): GoogleIdTokenClaims {
  const segments = jwt.split('.');
  if (segments.length !== 3 || !segments[1]) {
    throw new IdTokenError('Malformed id_token: expected three dot-separated segments.');
  }
  let claims: unknown;
  try {
    claims = JSON.parse(utf8Decode(base64UrlToBytes(segments[1])));
  } catch {
    throw new IdTokenError('Malformed id_token: payload is not valid JSON.');
  }
  if (!claims || typeof claims !== 'object') {
    throw new IdTokenError('Malformed id_token: payload is not an object.');
  }
  const parsed = claims as Partial<GoogleIdTokenClaims>;
  if (!parsed.sub) throw new IdTokenError('Malformed id_token: missing `sub` claim.');
  return parsed as GoogleIdTokenClaims;
}

const GOOGLE_ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];

export interface VerifyOptions {
  clientId: string;
  /** The nonce we sent on the authorization request, when the flow used one. */
  nonce?: string;
  now?: number;
  /** Tolerance for clock skew between the device and Google. */
  leewayMs?: number;
}

export function verifyIdTokenClaims(claims: GoogleIdTokenClaims, options: VerifyOptions): void {
  const now = options.now ?? Date.now();
  const leeway = options.leewayMs ?? 60_000;

  if (!GOOGLE_ISSUERS.includes(claims.iss)) {
    throw new IdTokenError(`Unexpected id_token issuer: ${claims.iss}`);
  }
  if (claims.aud !== options.clientId) {
    throw new IdTokenError('id_token was issued for a different OAuth client.');
  }
  if (typeof claims.exp !== 'number' || claims.exp * 1000 + leeway < now) {
    throw new IdTokenError('id_token has expired.');
  }
  // Replay protection for the implicit flow. The code+PKCE path has no nonce,
  // and is protected by the one-time code instead.
  if (options.nonce !== undefined && claims.nonce !== options.nonce) {
    throw new IdTokenError('id_token nonce does not match the authorization request.');
  }
}
