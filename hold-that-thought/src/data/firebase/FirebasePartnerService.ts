import { type Firestore, deleteField, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';

import { type Clock, systemClock } from '@/domain/clock';
import type { Exchange } from '@/domain/types';

import type { PartnerService } from '../repositories';
import { presenceDoc } from './paths';

// How often we tell the other device we are still holding, and how stale a
// heartbeat may be before we stop believing it. Firestore has no onDisconnect,
// so without a freshness window a closed tab mid-hold would leave the partner
// looking permanently present and the reveal would fire on its own.
const HEARTBEAT_MS = 3_000;
const FRESH_MS = 10_000;

export class FirebasePartnerService implements PartnerService {
  private timers = new Map<string, ReturnType<typeof setInterval>>();

  constructor(
    private readonly db: Firestore,
    private readonly coupleId: string,
    private readonly myId: string,
    private readonly partnerId: () => string | null,
    private readonly clock: Clock = systemClock
  ) {}

  // The simulated partner's whole reason for existing is gone: a real partner
  // answers on their own device, on their own time.
  start(): void {}
  stop(): void {
    for (const timer of this.timers.values()) clearInterval(timer);
    this.timers.clear();
  }
  async onExchangeCreated(_exchange: Exchange): Promise<void> {}

  requestPresence(exchangeId: string): void {
    if (this.timers.has(exchangeId)) return;
    const beat = () => {
      void setDoc(
        presenceDoc(this.db, this.coupleId, exchangeId),
        { [this.myId]: this.clock.now() },
        { merge: true }
      ).catch(() => undefined);
    };
    beat();
    this.timers.set(exchangeId, setInterval(beat, HEARTBEAT_MS));
  }

  releasePresence(exchangeId: string): void {
    const timer = this.timers.get(exchangeId);
    if (timer) clearInterval(timer);
    this.timers.delete(exchangeId);
    void updateDoc(presenceDoc(this.db, this.coupleId, exchangeId), {
      [this.myId]: deleteField(),
    }).catch(() => undefined);
  }

  subscribePresence(exchangeId: string, cb: (present: boolean) => void): () => void {
    // A stale heartbeat has to expire even when no write arrives to trigger a
    // snapshot, so re-evaluate on a timer as well as on change.
    let latest: number | null = null;
    const evaluate = () => {
      cb(latest !== null && this.clock.now() - latest < FRESH_MS);
    };

    const unsub = onSnapshot(
      presenceDoc(this.db, this.coupleId, exchangeId),
      (snap) => {
        const them = this.partnerId();
        const data = snap.data();
        latest = them && data ? ((data[them] as number | undefined) ?? null) : null;
        evaluate();
      },
      () => cb(false)
    );
    const ticker = setInterval(evaluate, 1_000);

    return () => {
      clearInterval(ticker);
      unsub();
    };
  }
}
