import type { Answer, Category, Exchange, QuestionPack } from '@/domain/types';

// THE BACKEND BOUNDARY.
// Screens and the store only ever touch these interfaces. Today they are backed
// by AsyncStorage + a mock partner; the Firebase milestone swaps in
// implementations backed by Auth/Firestore/FCM without touching any UI code.
// `subscribe` is deliberately shaped like Firestore's onSnapshot: push-based,
// returns an unsubscribe function.

export interface ExchangeRepository {
  list(): Promise<Exchange[]>;
  get(id: string): Promise<Exchange | null>;
  create(exchange: Exchange): Promise<void>;
  submitAnswer(exchangeId: string, answer: Answer): Promise<Exchange>;
  markRevealed(exchangeId: string, at: number): Promise<Exchange>;
  clearAll(): Promise<void>;
  subscribe(cb: (all: Exchange[]) => void): () => void;
}

export interface PackRepository {
  listPacks(): Promise<QuestionPack[]>;
  listCategories(): Promise<Category[]>;
}

// Simulates the other half of the couple. In the Firebase milestone this
// interface disappears: the real partner answers via their own device, and
// presence comes from a realtime channel.
export interface PartnerService {
  start(): void;
  stop(): void;
  onExchangeCreated(exchange: Exchange): Promise<void>;
  requestPresence(exchangeId: string): void;
  releasePresence(exchangeId: string): void;
  subscribePresence(exchangeId: string, cb: (present: boolean) => void): () => void;
}
