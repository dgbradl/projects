import {
  type RulesTestEnvironment,
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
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
});

describe.skipIf(available)('firestore.rules (emulator not running)', () => {
  it('skips, and says how to run them', () => {
    // Visible in the report so a green run is never mistaken for these having passed.
    expect(available).toBe(false);
  });
});
