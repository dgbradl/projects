import {
  type RulesTestEnvironment,
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteField, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

// These are the tests that prove the product's promise: that the SERVER, not
// the client, is what stops you reading your partner's answer early.
//
// They need the Firestore emulator, which needs a Java runtime:
//
//   brew install --cask temurin        # or any JDK
//   npx firebase emulators:start --only firestore
//   npm test
//
// Without it they skip rather than fail, so `npm test` stays usable for anyone
// who has not set the emulator up.

const HOST = process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080';
const [host, port] = HOST.split(':');

async function emulatorRunning(): Promise<boolean> {
  try {
    const res = await fetch(`http://${host}:${port}/`, { signal: AbortSignal.timeout(700) });
    return res.status < 500;
  } catch {
    return false;
  }
}

const available = await emulatorRunning();

const ME = 'uid-me';
const THEM = 'uid-them';
const OUTSIDER = 'uid-nosy';
const COUPLE = 'couple-1';
const EXCHANGE = 'exchange-1';
const GRENADE = 'exchange-grenade';

describe.skipIf(!available)('firestore.rules', () => {
  let env: RulesTestEnvironment;

  beforeAll(async () => {
    env = await initializeTestEnvironment({
      projectId: 'hold-that-thought-rules-test',
      firestore: { rules: readFileSync('firestore.rules', 'utf8'), host, port: Number(port) },
    });
  });

  afterAll(async () => env?.cleanup());

  beforeEach(async () => {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'couples', COUPLE), { memberIds: [ME, THEM], createdAt: 0 });
      await setDoc(doc(db, 'couples', COUPLE, 'exchanges', EXCHANGE), {
        id: EXCHANGE,
        revealPolicy: { mode: 'instant' },
        answeredBy: [ME],
        revealedAt: null,
      });
      await setDoc(doc(db, 'couples', COUPLE, 'exchanges', EXCHANGE, 'answers', ME), {
        authorId: ME,
        text: 'what I wrote',
        answeredAt: 1,
      });
      await setDoc(doc(db, 'couples', COUPLE, 'exchanges', EXCHANGE, 'answers', THEM), {
        authorId: THEM,
        text: 'THE SECRET',
        answeredAt: 2,
      });
    });
  });

  type TestDb = ReturnType<ReturnType<RulesTestEnvironment['authenticatedContext']>['firestore']>;
  const answerRef = (db: TestDb, uid: string) =>
    doc(db, 'couples', COUPLE, 'exchanges', EXCHANGE, 'answers', uid);

  it('lets a member read their own answer', async () => {
    const db = env.authenticatedContext(ME).firestore();
    await assertSucceeds(getDoc(answerRef(db, ME)));
  });

  it("REFUSES the partner's answer before the reveal", async () => {
    const db = env.authenticatedContext(ME).firestore();
    await assertFails(getDoc(answerRef(db, THEM)));
  });

  it("releases the partner's answer once both have answered on an instant reveal", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'couples', COUPLE, 'exchanges', EXCHANGE), {
        answeredBy: [ME, THEM],
      });
    });
    const db = env.authenticatedContext(ME).firestore();
    const snap = await assertSucceeds(getDoc(answerRef(db, THEM)));
    expect(snap.data()?.text).toBe('THE SECRET');
  });

  it('keeps a scheduled answer sealed until its time comes', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'couples', COUPLE, 'exchanges', EXCHANGE), {
        answeredBy: [ME, THEM],
        revealPolicy: { mode: 'scheduled', revealAt: Date.now() + 60_000 },
      });
    });
    const db = env.authenticatedContext(ME).firestore();
    await assertFails(getDoc(answerRef(db, THEM)));
  });

  it('will not let you reveal early to peek before answering yourself', async () => {
    // answeredBy is still [ME] only, so declaring it revealed must be refused.
    const db = env.authenticatedContext(ME).firestore();
    await assertFails(
      updateDoc(doc(db, 'couples', COUPLE, 'exchanges', EXCHANGE), { revealedAt: Date.now() })
    );
  });

  it('shuts out anyone who is not in the couple', async () => {
    const db = env.authenticatedContext(OUTSIDER).firestore();
    await assertFails(getDoc(doc(db, 'couples', COUPLE)));
    await assertFails(getDoc(answerRef(db, ME)));
  });

  it('refuses an unauthenticated reader entirely', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'couples', COUPLE)));
  });

  it('will not let a member rewrite an answer after seeing the other', async () => {
    const db = env.authenticatedContext(ME).firestore();
    await assertFails(updateDoc(answerRef(db, ME), { text: 'actually, something cleverer' }));
  });

  it('will not let you write an answer in your partner\'s name', async () => {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'couples', COUPLE), { memberIds: [ME, THEM], createdAt: 0 });
      await setDoc(doc(db, 'couples', COUPLE, 'exchanges', EXCHANGE), {
        id: EXCHANGE,
        revealPolicy: { mode: 'instant' },
        answeredBy: [],
        revealedAt: null,
      });
    });
    const db = env.authenticatedContext(ME).firestore();
    await assertFails(setDoc(answerRef(db, THEM), { authorId: THEM, text: 'forged', answeredAt: 1 }));
    await assertSucceeds(setDoc(answerRef(db, ME), { authorId: ME, text: 'mine', answeredAt: 1 }));
  });

  // The two-party agreement on a grenade. The client shows a frame and asks
  // both people to agree — but a screen is not a gate. These are the tests that
  // say the SERVER will not hand over either answer until both have.
  describe('grenade consent', () => {
    const grenadeAnswer = (db: TestDb, uid: string) =>
      doc(db, 'couples', COUPLE, 'exchanges', GRENADE, 'answers', uid);
    const consentRef = (db: TestDb) => doc(db, 'couples', COUPLE, 'consents', GRENADE);

    beforeEach(async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore();
        // Both have answered, on an INSTANT reveal — so the only thing that can
        // still be holding the answers back is the agreement.
        await setDoc(doc(db, 'couples', COUPLE, 'exchanges', GRENADE), {
          id: GRENADE,
          question: { questionId: 'starter-conflict-q27', grenadeId: 'G5' },
          revealPolicy: { mode: 'instant' },
          answeredBy: [ME, THEM],
          revealedAt: null,
        });
        await setDoc(grenadeAnswer(db as TestDb, ME), { authorId: ME, text: 'mine', answeredAt: 1 });
        await setDoc(grenadeAnswer(db as TestDb, THEM), { authorId: THEM, text: 'THE HARD ONE', answeredAt: 2 });
      });
    });

    async function agreeAs(uid: string) {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(consentRef(ctx.firestore() as TestDb), { [uid]: 1 }, { merge: true });
      });
    }

    it('withholds the answer even though an instant reveal would otherwise be due', async () => {
      const db = env.authenticatedContext(ME).firestore();
      await assertFails(getDoc(grenadeAnswer(db, THEM)));
    });

    it('is not satisfied by one of them agreeing', async () => {
      await agreeAs(ME);
      const db = env.authenticatedContext(ME).firestore();
      await assertFails(getDoc(grenadeAnswer(db, THEM)));
    });

    it('releases the answer once both have agreed', async () => {
      await agreeAs(ME);
      await agreeAs(THEM);
      const db = env.authenticatedContext(ME).firestore();
      const snap = await assertSucceeds(getDoc(grenadeAnswer(db, THEM)));
      expect(snap.data()?.text).toBe('THE HARD ONE');
    });

    it('refuses to mark it revealed before both have agreed', async () => {
      const db = env.authenticatedContext(ME).firestore();
      await assertFails(
        updateDoc(doc(db, 'couples', COUPLE, 'exchanges', GRENADE), { revealedAt: 999 })
      );
    });

    it('allows the reveal once both have agreed', async () => {
      await agreeAs(ME);
      await agreeAs(THEM);
      const db = env.authenticatedContext(ME).firestore();
      await assertSucceeds(
        updateDoc(doc(db, 'couples', COUPLE, 'exchanges', GRENADE), { revealedAt: 999 })
      );
    });

    it('lets you agree for yourself', async () => {
      const db = env.authenticatedContext(ME).firestore();
      await assertSucceeds(setDoc(consentRef(db), { [ME]: 1 }));
    });

    it('will not let you agree in your partner’s name', async () => {
      const db = env.authenticatedContext(ME).firestore();
      await assertFails(setDoc(consentRef(db), { [THEM]: 1 }));
    });

    // Otherwise an answer that became readable on the strength of an agreement
    // could be made unreadable again afterwards.
    it('will not let an agreement be withdrawn', async () => {
      await agreeAs(ME);
      await agreeAs(THEM);
      const db = env.authenticatedContext(ME).firestore();
      await assertFails(setDoc(consentRef(db), { [ME]: 1 }));
      await assertFails(updateDoc(consentRef(db), { [ME]: deleteField() }));
    });

    it('shuts an outsider out of the agreement entirely', async () => {
      const db = env.authenticatedContext(OUTSIDER).firestore();
      await assertFails(getDoc(consentRef(db)));
      await assertFails(setDoc(consentRef(db), { [OUTSIDER]: 1 }));
    });
  });
});
describe.skipIf(available)('firestore.rules (emulator not running)', () => {
  it('skips, and says how to run them', () => {
    // Visible in the report so a green run is never mistaken for these having passed.
    expect(available).toBe(false);
  });
});
