import type { Answer, Exchange } from '@/domain/types';

import type { ConsentState, ExchangeRepository, PartnerService } from '../repositories';

// What the app talks to between signing in and pairing. There is genuinely
// nothing to show yet — the shared history does not exist until two people are
// linked — so this reports empty rather than pretending to fail.

export class UnpairedExchangeRepository implements ExchangeRepository {
  async list(): Promise<Exchange[]> {
    return [];
  }
  async get(): Promise<Exchange | null> {
    return null;
  }
  async create(): Promise<void> {
    throw new Error('Pair with your partner before asking a question.');
  }
  async submitAnswer(_id: string, _answer: Answer): Promise<Exchange> {
    throw new Error('Pair with your partner first.');
  }
  async markRevealed(): Promise<Exchange> {
    throw new Error('Pair with your partner first.');
  }
  async clearAll(): Promise<void> {}
  subscribe(cb: (all: Exchange[]) => void): () => void {
    cb([]);
    return () => {};
  }
}

export class UnpairedPartnerService implements PartnerService {
  start(): void {}
  stop(): void {}
  async onExchangeCreated(): Promise<void> {}
  requestPresence(): void {}
  releasePresence(): void {}
  subscribePresence(_id: string, cb: (present: boolean) => void): () => void {
    cb(false);
    return () => {};
  }
  // There is nobody to agree with yet, so nobody has.
  async recordConsent(): Promise<void> {}
  subscribeConsent(_id: string, cb: (state: ConsentState) => void): () => void {
    cb({ mine: false, theirs: false });
    return () => {};
  }
}
