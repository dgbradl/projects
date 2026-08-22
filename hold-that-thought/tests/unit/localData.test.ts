import { describe, expect, it } from 'vitest';

import { LocalExchangeRepository } from '@/data/local/LocalExchangeRepository';
import { MockPartnerService } from '@/data/local/MockPartnerService';
import { memoryKV } from '@/data/local/storage';
import type { Clock } from '@/domain/clock';
import type { Exchange } from '@/domain/types';
import { LOCAL_COUPLE, ME, PARTNER } from '@/domain/types';

function fakeClock(start: number): Clock & { advance(ms: number): void } {
  let now = start;
  return {
    now: () => now,
    advance(ms: number) {
      now += ms;
    },
  };
}

function makeExchange(id = 'ex-1'): Exchange {
  return {
    id,
    coupleId: LOCAL_COUPLE,
    askerId: ME,
    responderId: PARTNER,
    question: { questionId: 'q1', categoryId: 'relationship', text: 'Test question, yes?', isCustom: false },
    revealPolicy: { mode: 'instant' },
    status: 'asked',
    answers: {},
    createdAt: 0,
    revealedAt: null,
  };
}

describe('LocalExchangeRepository', () => {
  it('round-trips exchanges through the KV store', async () => {
    const kv = memoryKV();
    const repo = new LocalExchangeRepository(kv);
    await repo.create(makeExchange());
    expect((await repo.list()).map((e) => e.id)).toEqual(['ex-1']);
    expect(await repo.get('ex-1')).not.toBeNull();
    expect(await repo.get('nope')).toBeNull();

    // a second repository over the same KV sees the data — persistence proof
    const repo2 = new LocalExchangeRepository(kv);
    expect((await repo2.list()).map((e) => e.id)).toEqual(['ex-1']);
  });

  it('notifies subscribers on mutations', async () => {
    const repo = new LocalExchangeRepository(memoryKV());
    const seen: number[] = [];
    const unsub = repo.subscribe((all) => seen.push(all.length));
    await repo.create(makeExchange());
    await repo.submitAnswer('ex-1', { authorId: ME, text: 'mine', answeredAt: 1 });
    unsub();
    expect(seen.at(-1)).toBe(1);
    const e = await repo.get('ex-1');
    expect(e?.answers[ME]?.text).toBe('mine');
  });
});

describe('MockPartnerService', () => {
  it('persists a pending answer and commits it only once due', async () => {
    const clock = fakeClock(1_000_000);
    const kv = memoryKV();
    const repo = new LocalExchangeRepository(kv, clock);
    const partner = new MockPartnerService(kv, repo, () => false, clock);

    const e = makeExchange();
    await repo.create(e);
    await repo.submitAnswer(e.id, { authorId: ME, text: 'mine', answeredAt: clock.now() });
    await partner.onExchangeCreated(e);

    await partner.materialize();
    expect((await repo.get(e.id))!.answers[PARTNER]).toBeUndefined();
    expect(await partner.partnerStage(e.id)).not.toBe('done');

    clock.advance(200_000); // past the max 3min delay
    await partner.materialize();
    const after = (await repo.get(e.id))!;
    expect(after.answers[PARTNER]?.text.length).toBeGreaterThan(0);
    expect(after.status).toBe('revealable');
    expect(await partner.partnerStage(e.id)).toBe('done');
  });

  it('survives a "restart": a fresh service over the same KV still delivers', async () => {
    const clock = fakeClock(1_000_000);
    const kv = memoryKV();
    const repo = new LocalExchangeRepository(kv, clock);
    const partner = new MockPartnerService(kv, repo, () => false, clock);
    const e = makeExchange();
    await repo.create(e);
    await partner.onExchangeCreated(e);

    clock.advance(200_000);
    // simulate app restart: new instances over the same storage
    const repo2 = new LocalExchangeRepository(kv, clock);
    const partner2 = new MockPartnerService(kv, repo2, () => false, clock);
    await partner2.materialize();
    expect((await repo2.get(e.id))!.answers[PARTNER]).toBeDefined();
  });

  it('impatient mode fast-forwards pending answers', async () => {
    const clock = fakeClock(1_000_000);
    const kv = memoryKV();
    const repo = new LocalExchangeRepository(kv, clock);
    let impatient = false;
    const partner = new MockPartnerService(kv, repo, () => impatient, clock);
    const e = makeExchange();
    await repo.create(e);
    await partner.onExchangeCreated(e);

    await partner.materialize();
    expect((await repo.get(e.id))!.answers[PARTNER]).toBeUndefined();

    impatient = true;
    await partner.materialize();
    expect((await repo.get(e.id))!.answers[PARTNER]).toBeDefined();
  });

  it('does not answer for exchanges the partner already answered', async () => {
    const clock = fakeClock(1_000_000);
    const kv = memoryKV();
    const repo = new LocalExchangeRepository(kv, clock);
    const partner = new MockPartnerService(kv, repo, () => true, clock);
    const e = makeExchange();
    await repo.create(e);
    await repo.submitAnswer(e.id, { authorId: PARTNER, text: 'already', answeredAt: clock.now() });
    await partner.onExchangeCreated(e);
    await partner.materialize();
    expect((await repo.get(e.id))!.answers[PARTNER].text).toBe('already');
  });
});
