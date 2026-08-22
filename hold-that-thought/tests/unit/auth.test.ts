import { describe, expect, it } from 'vitest';

import { GoogleAuthService, type GoogleAuthServiceOptions } from '@/data/auth/GoogleAuthService';
import { SESSION_KEY, SessionStore } from '@/data/auth/SessionStore';
import { memoryKV } from '@/data/local/storage';
import { SignInCancelledError } from '@/data/repositories';
import { IdTokenError, decodeIdToken, verifyIdTokenClaims } from '@/auth/idToken';
import { guestUser, initialsOf, userFromClaims } from '@/auth/user';
import type { Clock } from '@/domain/clock';
import type { GoogleIdTokenClaims } from '@/auth/idToken';

const CLIENT_ID = 'test-client.apps.googleusercontent.com';
const NOW = 1_700_000_000_000;

function base64Url(value: string): string {
  return Buffer.from(value, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function makeJwt(claims: Partial<GoogleIdTokenClaims>): string {
  const payload: Partial<GoogleIdTokenClaims> = {
    sub: '1234567890',
    iss: 'https://accounts.google.com',
    aud: CLIENT_ID,
    exp: Math.floor(NOW / 1000) + 3600,
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    picture: 'https://example.com/ada.jpg',
    ...claims,
  };
  return [base64Url(JSON.stringify({ alg: 'RS256' })), base64Url(JSON.stringify(payload)), 'signature'].join('.');
}

function fixedClock(now: number): Clock {
  return { now: () => now };
}

describe('decodeIdToken', () => {
  it('reads the claims out of a JWT payload', () => {
    const claims = decodeIdToken(makeJwt({}));
    expect(claims.sub).toBe('1234567890');
    expect(claims.email).toBe('ada@example.com');
    expect(claims.name).toBe('Ada Lovelace');
  });

  it('decodes non-ASCII names correctly', () => {
    const claims = decodeIdToken(makeJwt({ name: 'Ada Łovelace 💡' }));
    expect(claims.name).toBe('Ada Łovelace 💡');
  });

  it('handles payloads whose base64 needs padding', () => {
    // Vary the name length so the encoded payload lands on each padding case.
    for (const name of ['A', 'AB', 'ABC', 'ABCD']) {
      expect(decodeIdToken(makeJwt({ name })).name).toBe(name);
    }
  });

  it('rejects a token that is not three segments', () => {
    expect(() => decodeIdToken('not.a-jwt')).toThrow(IdTokenError);
  });

  it('rejects a payload with no subject', () => {
    const jwt = [base64Url('{}'), base64Url(JSON.stringify({ email: 'x@y.z' })), 'sig'].join('.');
    expect(() => decodeIdToken(jwt)).toThrow(/missing `sub`/);
  });

  it('rejects a payload that is not JSON', () => {
    expect(() => decodeIdToken(['a', base64Url('nonsense'), 'c'].join('.'))).toThrow(IdTokenError);
  });
});

describe('verifyIdTokenClaims', () => {
  const claims = () => decodeIdToken(makeJwt({ nonce: 'abc123' }));

  it('accepts a well-formed token', () => {
    expect(() => verifyIdTokenClaims(claims(), { clientId: CLIENT_ID, nonce: 'abc123', now: NOW })).not.toThrow();
  });

  it('accepts the bare issuer spelling Google also uses', () => {
    const c = decodeIdToken(makeJwt({ iss: 'accounts.google.com' }));
    expect(() => verifyIdTokenClaims(c, { clientId: CLIENT_ID, now: NOW })).not.toThrow();
  });

  it('rejects a token minted for another client', () => {
    expect(() => verifyIdTokenClaims(claims(), { clientId: 'someone-else', now: NOW })).toThrow(/different OAuth client/);
  });

  it('rejects a token from an unexpected issuer', () => {
    const c = decodeIdToken(makeJwt({ iss: 'https://evil.example.com' }));
    expect(() => verifyIdTokenClaims(c, { clientId: CLIENT_ID, now: NOW })).toThrow(/issuer/);
  });

  it('rejects an expired token', () => {
    const c = decodeIdToken(makeJwt({ exp: Math.floor(NOW / 1000) - 3600 }));
    expect(() => verifyIdTokenClaims(c, { clientId: CLIENT_ID, now: NOW })).toThrow(/expired/);
  });

  it('tolerates small clock skew', () => {
    const c = decodeIdToken(makeJwt({ exp: Math.floor(NOW / 1000) - 10 }));
    expect(() => verifyIdTokenClaims(c, { clientId: CLIENT_ID, now: NOW })).not.toThrow();
  });

  it('rejects a replayed token whose nonce does not match', () => {
    expect(() => verifyIdTokenClaims(claims(), { clientId: CLIENT_ID, nonce: 'different', now: NOW })).toThrow(/nonce/);
  });

  it('skips the nonce check when the flow did not use one', () => {
    const c = decodeIdToken(makeJwt({ nonce: undefined }));
    expect(() => verifyIdTokenClaims(c, { clientId: CLIENT_ID, now: NOW })).not.toThrow();
  });
});

describe('userFromClaims', () => {
  it('maps Google claims onto the account model', () => {
    const user = userFromClaims(decodeIdToken(makeJwt({})), NOW);
    expect(user).toMatchObject({
      id: '1234567890',
      provider: 'google',
      email: 'ada@example.com',
      name: 'Ada Lovelace',
      photoUrl: 'https://example.com/ada.jpg',
      createdAt: NOW,
      lastSignInAt: NOW,
    });
  });

  it('preserves createdAt when the same account signs back in', () => {
    const first = userFromClaims(decodeIdToken(makeJwt({})), NOW);
    const second = userFromClaims(decodeIdToken(makeJwt({})), NOW + 5000, first);
    expect(second.createdAt).toBe(NOW);
    expect(second.lastSignInAt).toBe(NOW + 5000);
  });

  it('treats a different Google account as a new account', () => {
    const first = userFromClaims(decodeIdToken(makeJwt({})), NOW);
    const second = userFromClaims(decodeIdToken(makeJwt({ sub: 'other' })), NOW + 5000, first);
    expect(second.createdAt).toBe(NOW + 5000);
  });

  it('falls back to the email local-part when no name is present', () => {
    const user = userFromClaims(decodeIdToken(makeJwt({ name: undefined, given_name: undefined })), NOW);
    expect(user.name).toBe('ada');
  });

  it('normalises a blank picture to null', () => {
    const user = userFromClaims(decodeIdToken(makeJwt({ picture: '  ' })), NOW);
    expect(user.photoUrl).toBeNull();
  });
});

describe('initialsOf', () => {
  it.each([
    ['Ada Lovelace', 'AL'],
    ['Ada', 'A'],
    ['Ada Byron King Lovelace', 'AL'],
    ['  ', '?'],
  ])('%s -> %s', (name, expected) => {
    expect(initialsOf({ name })).toBe(expected);
  });
});

describe('SessionStore', () => {
  it('round-trips a session', async () => {
    const store = new SessionStore(memoryKV());
    const user = guestUser(NOW);
    await store.write(user, NOW);
    expect((await store.read())?.user).toEqual(user);
  });

  it('returns null when nothing is stored', async () => {
    expect(await new SessionStore(memoryKV()).read()).toBeNull();
  });

  it('ignores a corrupted record rather than throwing', async () => {
    const kv = memoryKV();
    await kv.setItem(SESSION_KEY, '{"user":{"name":"no id"}}');
    expect(await new SessionStore(kv).read()).toBeNull();
  });

  it('clears the session', async () => {
    const kv = memoryKV();
    const store = new SessionStore(kv);
    await store.write(guestUser(NOW), NOW);
    await store.clear();
    expect(await store.read()).toBeNull();
  });
});

describe('GoogleAuthService', () => {
  function make(overrides: Partial<GoogleAuthServiceOptions> = {}) {
    const kv = memoryKV();
    const service = new GoogleAuthService(kv, {
      isConfigured: () => true,
      clock: fixedClock(NOW),
      prompt: async () => decodeIdToken(makeJwt({})),
      ...overrides,
    });
    return { kv, service };
  }

  it('starts signed out', async () => {
    const { service } = make();
    expect(await service.restore()).toBeNull();
  });

  it('signs in with Google and persists the session', async () => {
    const { kv, service } = make();
    const user = await service.signInWithGoogle();
    expect(user.provider).toBe('google');
    expect(user.email).toBe('ada@example.com');
    // survives a fresh service over the same storage, i.e. an app restart
    expect(await new GoogleAuthService(kv, { isConfigured: () => true }).restore()).toEqual(user);
  });

  it('never persists the raw id_token', async () => {
    const { kv, service } = make();
    await service.signInWithGoogle();
    expect(await kv.getItem(SESSION_KEY)).not.toContain('signature');
  });

  it('refuses to sign in when no client ID is configured', async () => {
    const { service } = make({ isConfigured: () => false });
    await expect(service.signInWithGoogle()).rejects.toThrow(/not configured/);
  });

  it('propagates cancellation without writing a session', async () => {
    const { service } = make({
      prompt: async () => {
        throw new SignInCancelledError();
      },
    });
    await expect(service.signInWithGoogle()).rejects.toBeInstanceOf(SignInCancelledError);
    expect(await service.restore()).toBeNull();
  });

  it('creates a guest account without Google', async () => {
    const { service } = make({ isConfigured: () => false });
    const user = await service.continueAsGuest();
    expect(user.provider).toBe('guest');
    expect(await service.restore()).toEqual(user);
  });

  it('keeps the same guest identity across sessions', async () => {
    const { service } = make();
    const first = await service.continueAsGuest();
    const second = await service.continueAsGuest();
    expect(second.id).toBe(first.id);
    expect(second.createdAt).toBe(first.createdAt);
  });

  it('signs out by clearing the session', async () => {
    const { service } = make();
    await service.signInWithGoogle();
    await service.signOut();
    expect(await service.restore()).toBeNull();
  });

  it('upgrades a guest to a Google account on sign-in', async () => {
    const { service } = make();
    await service.continueAsGuest();
    const user = await service.signInWithGoogle();
    expect(user.provider).toBe('google');
    expect((await service.restore())?.provider).toBe('google');
  });
});
