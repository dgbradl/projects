import {
  type Firestore,
  deleteDoc,
  getDoc,
  onSnapshot,
  runTransaction,
  setDoc,
} from 'firebase/firestore';

import { type Clock, systemClock } from '@/domain/clock';
import { newId } from '@/domain/ids';
import { INVITE_TTL_MS, isInviteExpired, newInviteCode, normalizeInviteCode } from '@/domain/inviteCode';
import { type Couple, InviteInvalidError, type Invite } from '@/domain/types';

import type { CoupleRepository } from '../repositories';
import { coupleDoc, inviteDoc, userDoc } from './paths';

const MAX_MEMBERS = 2;

export class FirebaseCoupleRepository implements CoupleRepository {
  constructor(
    private readonly db: Firestore,
    private readonly clock: Clock = systemClock
  ) {}

  /**
   * Two hops: the user document says which couple they belong to, the couple
   * document says who is in it. Re-subscribing to the inner document whenever
   * the outer one changes is what makes pairing land live on both phones —
   * the partner who redeems sees it immediately, and so does the inviter.
   */
  subscribe(userId: string, cb: (couple: Couple | null) => void): () => void {
    let innerUnsub: (() => void) | null = null;
    let currentCoupleId: string | null = null;

    const outerUnsub = onSnapshot(
      userDoc(this.db, userId),
      (snap) => {
        const coupleId = (snap.data()?.coupleId as string | undefined) ?? null;
        if (coupleId === currentCoupleId) return;
        currentCoupleId = coupleId;
        innerUnsub?.();
        innerUnsub = null;

        if (!coupleId) {
          cb(null);
          return;
        }
        innerUnsub = onSnapshot(
          coupleDoc(this.db, coupleId),
          (coupleSnap) => {
            const data = coupleSnap.data();
            cb(
              data
                ? {
                    id: coupleSnap.id,
                    memberIds: (data.memberIds as string[]) ?? [],
                    createdAt: (data.createdAt as number) ?? 0,
                  }
                : null
            );
          },
          () => cb(null)
        );
      },
      () => cb(null)
    );

    return () => {
      innerUnsub?.();
      outerUnsub();
    };
  }

  /**
   * Creating an invite implies creating the couple, so the inviter is a
   * one-person couple until someone joins. That keeps the exchange path stable:
   * you can start asking questions before your partner arrives.
   */
  async createInvite(userId: string): Promise<Invite> {
    const coupleId = await this.ensureCouple(userId);
    const now = this.clock.now();
    const invite: Invite = {
      code: newInviteCode(),
      coupleId,
      createdAt: now,
      expiresAt: now + INVITE_TTL_MS,
    };
    await setDoc(inviteDoc(this.db, invite.code), {
      coupleId: invite.coupleId,
      createdBy: userId,
      createdAt: invite.createdAt,
      expiresAt: invite.expiresAt,
    });
    return invite;
  }

  async redeemInvite(userId: string, rawCode: string): Promise<Couple> {
    const code = normalizeInviteCode(rawCode);
    const couple = await runTransaction(this.db, async (tx) => {
      const inviteSnap = await tx.get(inviteDoc(this.db, code));
      if (!inviteSnap.exists()) throw new InviteInvalidError();

      const invite = inviteSnap.data();
      if (isInviteExpired(invite.expiresAt as number, this.clock.now())) {
        throw new InviteInvalidError('That code has expired. Ask for a fresh one.');
      }
      if (invite.createdBy === userId) {
        throw new InviteInvalidError('That is your own code — send it to your partner.');
      }

      const coupleRef = coupleDoc(this.db, invite.coupleId as string);
      const coupleSnap = await tx.get(coupleRef);
      if (!coupleSnap.exists()) throw new InviteInvalidError();

      const memberIds = (coupleSnap.data().memberIds as string[]) ?? [];
      if (memberIds.includes(userId)) {
        // Already paired with them; redeeming again is a no-op, not a failure.
        return { id: coupleRef.id, memberIds, createdAt: coupleSnap.data().createdAt as number };
      }
      if (memberIds.length >= MAX_MEMBERS) {
        throw new InviteInvalidError('That code has already been used.');
      }

      const mine = await tx.get(userDoc(this.db, userId));
      const existing = mine.data()?.coupleId as string | undefined;
      if (existing && existing !== coupleRef.id) {
        throw new InviteInvalidError('You are already paired. Sign out to start over.');
      }

      // `redeemedCode` is not decoration: the security rule reads it back to
      // confirm this join was authorised by a real, unexpired invite. Without it
      // the rule has no way to tell a legitimate partner from anyone who knows a
      // couple id, so the write would have to be refused.
      tx.update(coupleRef, { memberIds: [...memberIds, userId], redeemedCode: code });
      tx.set(userDoc(this.db, userId), { coupleId: coupleRef.id }, { merge: true });
      return {
        id: coupleRef.id,
        memberIds: [...memberIds, userId],
        createdAt: coupleSnap.data().createdAt as number,
      };
    });

    // Single-use. Best-effort: the pairing above already committed, so a failure
    // to tidy up the code must not fail the join.
    await deleteDoc(inviteDoc(this.db, code)).catch(() => undefined);
    return couple;
  }

  private async ensureCouple(userId: string): Promise<string> {
    const mine = await getDoc(userDoc(this.db, userId));
    const existing = mine.data()?.coupleId as string | undefined;
    if (existing) return existing;

    const coupleId = newId();
    const createdAt = this.clock.now();
    await setDoc(coupleDoc(this.db, coupleId), { memberIds: [userId], createdAt });
    await setDoc(userDoc(this.db, userId), { coupleId }, { merge: true });
    return coupleId;
  }
}
