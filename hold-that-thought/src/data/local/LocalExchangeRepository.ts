import type { Clock } from '@/domain/clock';
import { systemClock } from '@/domain/clock';
import { statusOf, withAnswer, withRevealed } from '@/domain/exchangeMachine';
import type { Answer, Exchange } from '@/domain/types';

import type { ExchangeRepository } from '../repositories';
import { getJSON, setJSON, type KeyValueStore } from './storage';

const KEY = 'htt:exchanges';

export class LocalExchangeRepository implements ExchangeRepository {
  private subscribers = new Set<(all: Exchange[]) => void>();

  constructor(
    private kv: KeyValueStore,
    private clock: Clock = systemClock
  ) {}

  async list(): Promise<Exchange[]> {
    return getJSON<Exchange[]>(this.kv, KEY, []);
  }

  async get(id: string): Promise<Exchange | null> {
    const all = await this.list();
    return all.find((e) => e.id === id) ?? null;
  }

  async create(exchange: Exchange): Promise<void> {
    const all = await this.list();
    await this.save([...all, exchange]);
  }

  async submitAnswer(exchangeId: string, answer: Answer): Promise<Exchange> {
    return this.mutate(exchangeId, (e) => withAnswer(e, answer));
  }

  async markRevealed(exchangeId: string, at: number): Promise<Exchange> {
    // bothPresent=true: by the time the UI calls markRevealed for a
    // simultaneous exchange, the presence ritual has already completed.
    return this.mutate(exchangeId, (e) => withRevealed(e, at, true));
  }

  async clearAll(): Promise<void> {
    await this.save([]);
  }

  subscribe(cb: (all: Exchange[]) => void): () => void {
    this.subscribers.add(cb);
    void this.list().then((all) => cb(all));
    return () => {
      this.subscribers.delete(cb);
    };
  }

  // Re-emit current data to subscribers (used by the partner service after
  // it commits pending answers, and by time-based ticks).
  async notify(): Promise<void> {
    const all = await this.list();
    // refresh cached status fields that depend on the clock (scheduled reveals)
    const now = this.clock.now();
    const refreshed = all.map((e) => ({ ...e, status: statusOf(e, now) }));
    for (const cb of this.subscribers) cb(refreshed);
  }

  private async mutate(exchangeId: string, fn: (e: Exchange) => Exchange): Promise<Exchange> {
    const all = await this.list();
    const idx = all.findIndex((e) => e.id === exchangeId);
    if (idx < 0) throw new Error(`exchange ${exchangeId} not found`);
    const next = fn(all[idx]);
    const copy = [...all];
    copy[idx] = next;
    await this.save(copy);
    return next;
  }

  private async save(all: Exchange[]): Promise<void> {
    await setJSON(this.kv, KEY, all);
    await this.notify();
  }
}
