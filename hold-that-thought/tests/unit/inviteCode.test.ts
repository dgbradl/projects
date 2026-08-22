import { describe, expect, it } from 'vitest';

import {
  INVITE_CODE_LENGTH,
  isInviteExpired,
  isWellFormedInviteCode,
  newInviteCode,
  normalizeInviteCode,
} from '@/domain/inviteCode';

describe('invite codes', () => {
  it('generates well-formed codes of the advertised length', () => {
    for (let i = 0; i < 200; i += 1) {
      const code = newInviteCode();
      expect(code).toHaveLength(INVITE_CODE_LENGTH);
      expect(isWellFormedInviteCode(code)).toBe(true);
    }
  });

  it('never emits characters people confuse when reading aloud', () => {
    const confusable = /[OI0L1UVSZB852]/;
    const sample = Array.from({ length: 300 }, () => newInviteCode()).join('');
    expect(sample).not.toMatch(confusable);
  });

  it('does not repeat itself over a realistic number of invites', () => {
    const codes = new Set(Array.from({ length: 2000 }, () => newInviteCode()));
    expect(codes.size).toBe(2000);
  });

  it('forgives how people actually type a code', () => {
    const code = newInviteCode();
    const messy = ` ${code.slice(0, 4).toLowerCase()}-${code.slice(4)} `;
    expect(normalizeInviteCode(messy)).toBe(code);
    expect(isWellFormedInviteCode(messy)).toBe(true);
  });

  it('rejects codes of the wrong shape', () => {
    expect(isWellFormedInviteCode('')).toBe(false);
    expect(isWellFormedInviteCode('ACDEFGH')).toBe(false); // too short
    expect(isWellFormedInviteCode('ACDEFGHJK')).toBe(false); // too long
    expect(isWellFormedInviteCode('ACDEFGH0')).toBe(false); // excluded character
  });

  it('treats an invite as expired only at or after its deadline', () => {
    expect(isInviteExpired(1_000, 999)).toBe(false);
    expect(isInviteExpired(1_000, 1_000)).toBe(true);
    expect(isInviteExpired(1_000, 1_001)).toBe(true);
  });
});
