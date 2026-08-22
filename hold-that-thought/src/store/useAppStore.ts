import { create } from 'zustand';

import { createLocalRepositories } from '@/data';
import { asyncStorageKV } from '@/data/local/asyncStorageKV';
import { getJSON, setJSON } from '@/data/local/storage';
import { newId } from '@/domain/ids';
import type { Category, CategoryId, Exchange, QuestionPack, RevealPolicy } from '@/domain/types';
import { LOCAL_COUPLE, ME, PARTNER } from '@/domain/types';

const SETTINGS_KEY = 'htt:settings';

export interface Settings {
  partnerName: string;
  impatientMode: boolean;
  // has the first-launch welcome screen been dismissed?
  welcomed: boolean;
}

const defaultSettings: Settings = { partnerName: 'Alex', impatientMode: false, welcomed: false };

// Wired once at module level; screens get everything through the store, and the
// reveal screen reaches the partner service for presence via getRepos().
const repos = createLocalRepositories(asyncStorageKV, () => useAppStore.getState().settings.impatientMode);

export function getRepos() {
  return repos;
}

export interface AskInput {
  questionId: string | null;
  categoryId: CategoryId;
  text: string;
  isCustom: boolean;
  revealPolicy: RevealPolicy;
}

interface AppState {
  hydrated: boolean;
  exchanges: Exchange[];
  packs: QuestionPack[];
  categories: Category[];
  settings: Settings;
  now: number;

  init(): Promise<void>;
  ask(input: AskInput): Promise<Exchange>;
  answer(exchangeId: string, text: string): Promise<void>;
  reveal(exchangeId: string): Promise<void>;
  resetAll(): Promise<void>;
  setPartnerName(name: string): Promise<void>;
  setImpatientMode(on: boolean): Promise<void>;
  setWelcomed(on: boolean): Promise<void>;
}

let initialized = false;
let unsubscribe: (() => void) | null = null;
let tick: ReturnType<typeof setInterval> | null = null;

export const useAppStore = create<AppState>((set, get) => ({
  hydrated: false,
  exchanges: [],
  packs: [],
  categories: [],
  settings: defaultSettings,
  now: Date.now(),

  async init() {
    if (initialized) return;
    initialized = true;

    const [settings, packs, categories] = await Promise.all([
      getJSON<Settings>(asyncStorageKV, SETTINGS_KEY, defaultSettings),
      repos.packs.listPacks(),
      repos.packs.listCategories(),
    ]);
    set({ settings: { ...defaultSettings, ...settings }, packs, categories });

    unsubscribe = repos.exchanges.subscribe((all) => {
      set({ exchanges: all, now: Date.now() });
    });
    repos.partner.start();
    tick = setInterval(() => set({ now: Date.now() }), 5000);
    set({ hydrated: true });
  },

  async ask(input) {
    const now = Date.now();
    const exchange: Exchange = {
      id: newId(),
      coupleId: LOCAL_COUPLE,
      askerId: ME,
      responderId: PARTNER,
      question: {
        questionId: input.questionId,
        categoryId: input.categoryId,
        text: input.text,
        isCustom: input.isCustom,
      },
      revealPolicy: input.revealPolicy,
      status: 'asked',
      answers: {},
      createdAt: now,
      revealedAt: null,
    };
    await repos.exchanges.create(exchange);
    await repos.partner.onExchangeCreated(exchange);
    return exchange;
  },

  async answer(exchangeId, text) {
    await repos.exchanges.submitAnswer(exchangeId, {
      authorId: ME,
      text,
      answeredAt: Date.now(),
    });
  },

  async reveal(exchangeId) {
    await repos.exchanges.markRevealed(exchangeId, Date.now());
  },

  async resetAll() {
    await repos.exchanges.clearAll();
  },

  async setPartnerName(name) {
    const settings = { ...get().settings, partnerName: name.trim() || defaultSettings.partnerName };
    set({ settings });
    await setJSON(asyncStorageKV, SETTINGS_KEY, settings);
  },

  async setImpatientMode(on) {
    const settings = { ...get().settings, impatientMode: on };
    set({ settings });
    await setJSON(asyncStorageKV, SETTINGS_KEY, settings);
  },

  async setWelcomed(on) {
    const settings = { ...get().settings, welcomed: on };
    set({ settings });
    await setJSON(asyncStorageKV, SETTINGS_KEY, settings);
  },
}));

// test/hot-reload hygiene
export function teardownAppStore() {
  unsubscribe?.();
  unsubscribe = null;
  if (tick) clearInterval(tick);
  tick = null;
  repos.partner.stop();
  initialized = false;
}
