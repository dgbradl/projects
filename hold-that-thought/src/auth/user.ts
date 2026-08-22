// Pure mapping from provider claims to our account model.

import { newId } from '@/domain/ids';
import type { GoogleIdTokenClaims } from '@/auth/idToken';
import type { User } from '@/domain/types';

/** Best-effort display name: Google always sends one of these for a real account. */
function displayName(claims: GoogleIdTokenClaims): string {
  const candidate = claims.name?.trim() || claims.given_name?.trim();
  if (candidate) return candidate;
  const local = claims.email?.split('@')[0]?.trim();
  return local || 'Friend';
}

/**
 * Build (or refresh) the account for a set of Google claims. Passing the
 * previously stored user preserves `createdAt`, so "member since" stays honest
 * across re-authentication.
 */
export function userFromClaims(claims: GoogleIdTokenClaims, now: number, existing?: User | null): User {
  const isSameAccount = existing?.id === claims.sub && existing?.provider === 'google';
  return {
    id: claims.sub,
    provider: 'google',
    email: claims.email?.trim() || null,
    name: displayName(claims),
    photoUrl: claims.picture?.trim() || null,
    createdAt: isSameAccount ? existing.createdAt : now,
    lastSignInAt: now,
  };
}

/**
 * A device-local account. Keeps the prototype playable before OAuth client IDs
 * exist, and gives everything downstream a real `User` to key off rather than a
 * null special case.
 */
export function guestUser(now: number, existing?: User | null): User {
  const reuse = existing?.provider === 'guest' ? existing : null;
  return {
    id: reuse?.id ?? `guest-${newId()}`,
    provider: 'guest',
    email: null,
    name: reuse?.name ?? 'Guest',
    photoUrl: null,
    createdAt: reuse?.createdAt ?? now,
    lastSignInAt: now,
  };
}

/** Initials for the avatar chip, e.g. "Ada Lovelace" -> "AL". */
export function initialsOf(user: Pick<User, 'name'>): string {
  const parts = user.name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
