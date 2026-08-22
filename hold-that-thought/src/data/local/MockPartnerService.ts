import type { Clock } from '@/domain/clock';
import { systemClock } from '@/domain/clock';
import { canAnswer, questionParts } from '@/domain/exchangeMachine';
import type { Exchange } from '@/domain/types';
import { PARTNER } from '@/domain/types';

import { pickPartnerAnswer } from '../seed';
import type { ConsentState, PartnerService } from '../repositories';
import type { LocalExchangeRepository } from './LocalExchangeRepository';
import { getJSON, setJSON, type KeyValueStore } from './storage';

const PENDING_KEY = 'htt:pendingPartnerAnswers';
const CONSENT_KEY = 'htt:grenadeConsents';

interface PendingAnswer {
  exchangeId: string;
  text: string;
  /** One entry per prompt on a pair card. Absent on answers queued before
   *  pair cards existed, and on ordinary single-prompt questions. */
  texts?: string[];
  dueAt: number;
}

// Simulates "Alex", the other half of the couple, believably on one device.
// Key rule: partner answers are PERSISTED timestamps, never live JS timers —
// kill the app, come back later, and Alex answered while you were away.
export class MockPartnerService implements PartnerService {
  private interval: ReturnType<typeof setInterval> | null = null;
  private presence = new Map<string, boolean>();
  private presenceSubs = new Map<string, Set<(present: boolean) => void>>();
  private presenceTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private consentSubs = new Map<string, Set<(state: ConsentState) => void>>();
  private consentTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(
    private kv: KeyValueStore,
    private repo: LocalExchangeRepository,
    private isImpatient: () => boolean,
    private clock: Clock = systemClock
  ) {}

  start(): void {
    if (this.interval) return;
    this.interval = setInterval(() => void this.materialize(), 3000);
    void this.materialize();
  }

  stop(): void {
    if (this.interval) clearInterval(this.interval);
    this.interval = null;
    for (const t of this.presenceTimers.values()) clearTimeout(t);
    this.presenceTimers.clear();
    for (const t of this.consentTimers.values()) clearTimeout(t);
    this.consentTimers.clear();
  }

  // Alex "receives" the question and will answer after a delay.
  async onExchangeCreated(exchange: Exchange): Promise<void> {
    if (exchange.responderId !== PARTNER) return;
    const now = this.clock.now();
    const delay = this.isImpatient()
      ? 3_000
      : 45_000 + Math.floor(Math.random() * 135_000); // 45s – 3min
    const seed = hashCode(exchange.id);
    // A pair gets one answer per prompt, drawn from different points in the
    // bank so Alex does not guess and answer with the same sentence.
    const texts = questionParts(exchange).map((_, i) =>
      pickPartnerAnswer(exchange.question.categoryId, seed + i * 7919)
    );
    const pending: PendingAnswer = {
      exchangeId: exchange.id,
      text: texts[0],
      texts,
      dueAt: now + delay,
    };
    const all = await this.pending();
    await setJSON(this.kv, PENDING_KEY, [...all.filter((p) => p.exchangeId !== exchange.id), pending]);
  }

  // Commit any due pending answers. Runs on start, on an interval, and can be
  // called on app foreground.
  async materialize(): Promise<void> {
    const now = this.clock.now();
    const all = await this.pending();
    // impatient mode fast-forwards answers that were scheduled while patient
    const due = all.filter((p) => p.dueAt <= now || this.isImpatient());
    if (due.length === 0) {
      // still let time-based statuses (scheduled reveals) refresh
      await this.repo.notify();
      return;
    }
    const remaining = all.filter((p) => !due.includes(p));
    for (const p of due) {
      const exchange = await this.repo.get(p.exchangeId);
      if (exchange && canAnswer(exchange, PARTNER)) {
        const texts = p.texts ?? [p.text];
        await this.repo.submitAnswer(p.exchangeId, {
          authorId: PARTNER,
          text: texts[0],
          texts: texts.length > 1 ? texts : null,
          answeredAt: now,
        });
      }
    }
    await setJSON(this.kv, PENDING_KEY, remaining);
  }

  // Status copy for the waiting screen, staged by how close Alex's answer is.
  async partnerStage(exchangeId: string): Promise<'unseen' | 'thinking' | 'done'> {
    const all = await this.pending();
    const p = all.find((x) => x.exchangeId === exchangeId);
    if (!p) return 'done';
    const now = this.clock.now();
    return p.dueAt - now > 30_000 ? 'unseen' : 'thinking';
  }

  // --- simultaneous-reveal presence simulation (in-memory only) ---

  requestPresence(exchangeId: string): void {
    if (this.presence.get(exchangeId)) return;
    if (this.presenceTimers.has(exchangeId)) return;
    const delay = this.isImpatient() ? 600 : 1_500 + Math.random() * 1_500;
    const timer = setTimeout(() => {
      this.presenceTimers.delete(exchangeId);
      this.presence.set(exchangeId, true);
      this.emitPresence(exchangeId, true);
    }, delay);
    this.presenceTimers.set(exchangeId, timer);
  }

  releasePresence(exchangeId: string): void {
    const timer = this.presenceTimers.get(exchangeId);
    if (timer) clearTimeout(timer);
    this.presenceTimers.delete(exchangeId);
    this.presence.set(exchangeId, false);
    this.emitPresence(exchangeId, false);
  }

  subscribePresence(exchangeId: string, cb: (present: boolean) => void): () => void {
    let subs = this.presenceSubs.get(exchangeId);
    if (!subs) {
      subs = new Set();
      this.presenceSubs.set(exchangeId, subs);
    }
    subs.add(cb);
    cb(this.presence.get(exchangeId) ?? false);
    return () => {
      subs.delete(cb);
    };
  }

  private emitPresence(exchangeId: string, present: boolean): void {
    for (const cb of this.presenceSubs.get(exchangeId) ?? []) cb(present);
  }

  // --- grenade consent simulation ---
  //
  // Persisted, unlike presence: agreeing is not a heartbeat, and it has to
  // survive a reload the way the real Firestore document does. Alex agrees a
  // beat after you do — which is the honest limit of a simulated partner. On
  // the real path this is two people on two devices, and the security rules,
  // not this class, are what make the gate hold.

  async recordConsent(exchangeId: string): Promise<void> {
    const all = await this.consents();
    if (!all[exchangeId]?.mine) {
      await setJSON(this.kv, CONSENT_KEY, { ...all, [exchangeId]: { mine: true, theirs: false } });
    }
    const delay = this.isImpatient() ? 600 : 2_000 + Math.random() * 2_000;
    const timer = setTimeout(() => {
      this.consentTimers.delete(exchangeId);
      void this.agreeAsPartner(exchangeId);
    }, delay);
    this.consentTimers.set(exchangeId, timer);
    this.emitConsent(exchangeId, { mine: true, theirs: false });
  }

  subscribeConsent(exchangeId: string, cb: (state: ConsentState) => void): () => void {
    let subs = this.consentSubs.get(exchangeId);
    if (!subs) {
      subs = new Set();
      this.consentSubs.set(exchangeId, subs);
    }
    subs.add(cb);
    void this.consents().then((all) => cb(all[exchangeId] ?? { mine: false, theirs: false }));
    return () => {
      subs.delete(cb);
    };
  }

  private async agreeAsPartner(exchangeId: string): Promise<void> {
    const all = await this.consents();
    const state: ConsentState = { mine: all[exchangeId]?.mine ?? false, theirs: true };
    await setJSON(this.kv, CONSENT_KEY, { ...all, [exchangeId]: state });
    this.emitConsent(exchangeId, state);
  }

  private emitConsent(exchangeId: string, state: ConsentState): void {
    for (const cb of this.consentSubs.get(exchangeId) ?? []) cb(state);
  }

  private consents(): Promise<Record<string, ConsentState>> {
    return getJSON<Record<string, ConsentState>>(this.kv, CONSENT_KEY, {});
  }

  private pending(): Promise<PendingAnswer[]> {
    return getJSON<PendingAnswer[]>(this.kv, PENDING_KEY, []);
  }
}

function hashCode(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}
