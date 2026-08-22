// Invite codes are read aloud, texted, and typed in by hand, so the alphabet
// drops every character pair people confuse: O/0, I/1/L, U/V, S/5, Z/2, B/8.
// What is left is 8-bit-friendly and unambiguous over a phone call.
const ALPHABET = 'ACDEFGHJKMNPQRTWXY34679';
const LENGTH = 8;

/** ~23^8 ≈ 7.9e10 codes; combined with expiry, guessing one is not a concern. */
export const INVITE_CODE_LENGTH = LENGTH;
export const INVITE_TTL_MS = 24 * 60 * 60 * 1000;

function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(out);
    return out;
  }
  // RN runtimes without WebCrypto. Codes are short-lived and single-use, and a
  // guess still has to beat the expiry window, so Math.random is acceptable here.
  for (let i = 0; i < n; i += 1) out[i] = Math.floor(Math.random() * 256);
  return out;
}

export function newInviteCode(): string {
  // Reject bytes in the final partial block so every letter stays equally likely.
  const limit = Math.floor(256 / ALPHABET.length) * ALPHABET.length;
  let code = '';
  while (code.length < LENGTH) {
    for (const byte of randomBytes(LENGTH)) {
      if (byte >= limit) continue;
      code += ALPHABET[byte % ALPHABET.length];
      if (code.length === LENGTH) break;
    }
  }
  return code;
}

/**
 * People type these with spaces, dashes and the wrong case, and phones like to
 * capitalise the first letter. Fold all of that away before looking a code up.
 */
export function normalizeInviteCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function isWellFormedInviteCode(input: string): boolean {
  const code = normalizeInviteCode(input);
  return code.length === LENGTH && [...code].every((c) => ALPHABET.includes(c));
}

export function isInviteExpired(expiresAt: number, now: number): boolean {
  return now >= expiresAt;
}
