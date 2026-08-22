import { type Firestore, getDoc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';

import { type Clock, systemClock } from '@/domain/clock';
import { statusOf, withAnswer, withRevealed } from '@/domain/exchangeMachine';
import type { Answer, Exchange } from '@/domain/types';

import type { ExchangeRepository } from '../repositories';
import { answerDoc, exchangeDoc, exchangesCol } from './paths';

/** The exchange document: everything except what anyone actually wrote. */
type ExchangeDoc = Omit<Exchange, 'answers' | 'status'> & { answeredBy: string[] };

/** A stand-in for an answer we know exists but are not allowed to read yet. */
export function redactedAnswer(authorId: string): Answer {
  return { authorId, text: '', answeredAt: 0, redacted: true };
}

/**
 * Who we may read the text of, given who we are and whether the reveal has
 * fired. Pure, and deliberately separate from Firestore: this is the rule the
 * client mirrors, and the security rules enforce. If the two ever disagree the
 * server wins — the worst case is a redacted placeholder, never a leak.
 */
export function isAnswerReadable(authorId: string, myId: string, revealed: boolean): boolean {
  return authorId === myId || revealed;
}

/** True when the exchange document says the reveal has happened. */
export function isRevealed(revealedAt: number | null | undefined): boolean {
  return revealedAt !== null && revealedAt !== undefined;
}

export class FirebaseExchangeRepository implements ExchangeRepository {
  // Answer text, once we have been allowed to read it. Answers are written once
  // and never edited, so caching by (exchange, reveal state) means a snapshot
  // does not refetch text it already holds.
  private answerCache = new Map<string, Answer>();

  constructor(
    private readonly db: Firestore,
    private readonly coupleId: string,
    private readonly myId: string,
    private readonly clock: Clock = systemClock
  ) {}

  async list(): Promise<Exchange[]> {
    return new Promise((resolve, reject) => {
      const unsub = this.subscribe((all) => {
        unsub();
        resolve(all);
      });
      setTimeout(() => {
        unsub();
        reject(new Error('Timed out reading exchanges'));
      }, 15_000);
    });
  }

  async get(id: string): Promise<Exchange | null> {
    const snap = await getDoc(exchangeDoc(this.db, this.coupleId, id));
    if (!snap.exists()) return null;
    return this.hydrate(snap.data() as ExchangeDoc);
  }

  async create(exchange: Exchange): Promise<void> {
    const { answers: _answers, status: _status, ...rest } = exchange;
    const payload: ExchangeDoc = { ...rest, coupleId: this.coupleId, answeredBy: [] };
    await setDoc(exchangeDoc(this.db, this.coupleId, exchange.id), payload);
  }

  /**
   * The answer text goes to its own document, which only its author may read
   * until the reveal; the exchange document records only THAT they answered.
   * Two writes, deliberately not a transaction: the answer must land first, so
   * a failure between them shows as "not answered yet" rather than as an
   * answer the partner can never see.
   */
  async submitAnswer(exchangeId: string, answer: Answer): Promise<Exchange> {
    const current = await this.get(exchangeId);
    if (!current) throw new Error(`exchange ${exchangeId} not found`);
    // Runs the same domain guard the local repository does, so double answers
    // and answers after the reveal are rejected identically on both paths.
    const next = withAnswer(current, answer);

    // `passed` lives on the answer document, not the exchange, so it is sealed
    // by the same rule the text is: a pass is not visible until the reveal.
    await setDoc(answerDoc(this.db, this.coupleId, exchangeId, answer.authorId), {
      authorId: answer.authorId,
      text: answer.text,
      answeredAt: answer.answeredAt,
      passed: answer.passed === true,
      texts: answer.texts ?? null,
    });
    await updateDoc(exchangeDoc(this.db, this.coupleId, exchangeId), {
      answeredBy: Object.keys(next.answers),
    });
    return next;
  }

  async markRevealed(exchangeId: string, at: number): Promise<Exchange> {
    const current = await this.get(exchangeId);
    if (!current) throw new Error(`exchange ${exchangeId} not found`);
    const next = withRevealed(current, at, true);
    await updateDoc(exchangeDoc(this.db, this.coupleId, exchangeId), { revealedAt: at });
    return next;
  }

  async clearAll(): Promise<void> {
    // Deliberately unimplemented: on a shared couple this would erase your
    // partner's history too. Settings offers sign-out instead.
    throw new Error('Shared exchanges cannot be cleared from one device.');
  }

  subscribe(cb: (all: Exchange[]) => void): () => void {
    return onSnapshot(exchangesCol(this.db, this.coupleId), (snap) => {
      const docs = snap.docs.map((d) => d.data() as ExchangeDoc);
      void Promise.all(docs.map((d) => this.hydrate(d))).then((all) => {
        cb(all.sort((a, b) => b.createdAt - a.createdAt));
      });
    });
  }

  /**
   * Rebuilds the domain Exchange. Answers we may not read yet become redacted
   * placeholders, so every status calculation still counts them correctly while
   * the text stays where it belongs — on the server, behind a rule.
   */
  private async hydrate(data: ExchangeDoc): Promise<Exchange> {
    const revealed = isRevealed(data.revealedAt);
    const answeredBy = data.answeredBy ?? [];

    const entries = await Promise.all(
      answeredBy.map(async (authorId) => {
        if (!isAnswerReadable(authorId, this.myId, revealed)) {
          return [authorId, redactedAnswer(authorId)] as const;
        }
        const answer = await this.readAnswer(data.id, authorId, revealed);
        return [authorId, answer] as const;
      })
    );

    const answers = Object.fromEntries(entries) as Record<string, Answer>;
    const exchange: Exchange = { ...data, answers, status: 'asked' };
    return { ...exchange, status: statusOf(exchange, this.clock.now()) };
  }

  private async readAnswer(exchangeId: string, authorId: string, revealed: boolean): Promise<Answer> {
    const key = `${exchangeId}:${authorId}:${revealed}`;
    const cached = this.answerCache.get(key);
    if (cached) return cached;

    try {
      const snap = await getDoc(answerDoc(this.db, this.coupleId, exchangeId, authorId));
      const data = snap.data();
      if (!data) return redactedAnswer(authorId);
      const answer: Answer = {
        authorId,
        text: data.text as string,
        answeredAt: data.answeredAt as number,
        passed: data.passed === true,
        texts: (data.texts as string[] | null | undefined) ?? null,
      };
      this.answerCache.set(key, answer);
      return answer;
    } catch {
      // Rules said no. That is the system working: treat it as still sealed
      // rather than as an error the user has to see.
      return redactedAnswer(authorId);
    }
  }
}
