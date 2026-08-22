import { create } from 'zustand';

import { type Repositories, bindCouple, createFirebaseRepositories, createLocalRepositories, shouldUseFirebase } from '@/data';
import { asyncStorageKV } from '@/data/local/asyncStorageKV';
import { getJSON, setJSON } from '@/data/local/storage';
import { toCards, type Card } from '@/domain/cards';
import { grenades, pairSequences } from '@/data/seed';
import { newId } from '@/domain/ids';
import { SignInCancelledError } from '@/data/repositories';
import type {
  AuthStatus,
  Category,
  CategoryId,
  Couple,
  Exchange,
  Grenade,
  QuestionPack,
  RevealPolicy,
  User,
} from '@/domain/types';
import { LOCAL_COUPLE, ME, PARTNER } from '@/domain/types';

const SETTINGS_KEY = 'htt:settings';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong signing in.';
}

export interface Settings {
  partnerName: string;
  impatientMode: boolean;
  /** Off until the couple asks for grenade cards. See drawable() in cards.ts. */
  grenadesEnabled: boolean;
}

const defaultSettings: Settings = { partnerName: 'Alex', impatientMode: false, grenadesEnabled: false };

// Which stack we run on is decided by configuration (see shouldUseFirebase).
// `repos` is mutable because the exchange stack cannot exist until we know which
// couple we belong to — pairing happens after sign-in. Screens never hold a
// reference: they read state, or call getRepos() at the moment they need it.
let repos: Repositories = shouldUseFirebase()
  ? createFirebaseRepositories()
  : createLocalRepositories(asyncStorageKV, () => useAppStore.getState().settings.impatientMode);

export function getRepos(): Repositories {
  return repos;
}

export interface AskInput {
  questionId: string | null;
  categoryId: CategoryId;
  text: string;
  isCustom: boolean;
  /** Both prompts for a pair card; null for an ordinary one. */
  parts: string[] | null;
  /** 'G1'…'G5' when this is a grenade; null otherwise. */
  grenadeId: string | null;
  revealPolicy: RevealPolicy;
}

interface AppState {
  hydrated: boolean;
  /** 'local' = single device with a simulated partner; 'firebase' = the real thing. */
  mode: 'local' | 'firebase';
  // Accounts. `user === null` is the signed-out gate the welcome screen sits behind.
  user: User | null;
  authStatus: AuthStatus;
  authError: string | null;
  googleConfigured: boolean;
  // Pairing. `couple === null` while signed in is the gate the pair screen sits
  // behind, exactly as `user === null` gates the welcome screen.
  couple: Couple | null;
  pairError: string | null;
  // Who "me" and "them" are. Locally these stay the ME/PARTNER literals so the
  // mock path is unchanged; once paired they are the two real account ids.
  myId: string;
  partnerId: string | null;
  exchanges: Exchange[];
  packs: QuestionPack[];
  /** What the decks deal: packs with each pair folded into one card. */
  cards: Card[];
  /** Framing for the heavy cards, looked up by the id an exchange snapshots. */
  grenades: Grenade[];
  categories: Category[];
  settings: Settings;
  now: number;

  init(): Promise<void>;
  signInWithGoogle(): Promise<void>;
  createInvite(): Promise<string>;
  redeemInvite(code: string): Promise<void>;
  clearPairError(): void;
  continueAsGuest(): Promise<void>;
  signOut(): Promise<void>;
  clearAuthError(): void;
  ask(input: AskInput): Promise<Exchange>;
  answer(exchangeId: string, texts: string[]): Promise<void>;
  pass(exchangeId: string): Promise<void>;
  reveal(exchangeId: string): Promise<void>;
  resetAll(): Promise<void>;
  setPartnerName(name: string): Promise<void>;
  setImpatientMode(on: boolean): Promise<void>;
  setGrenadesEnabled(on: boolean): Promise<void>;
}

let unsubCouple: (() => void) | null = null;
let initialized = false;

type SetState = (partial: Partial<AppState>) => void;

/**
 * (Re)point the store at whatever exchange stack is current. Called on launch
 * and again whenever pairing swaps an unpaired stack for a couple-bound one.
 */
function attachExchanges(set: SetState): void {
  unsubscribe?.();
  unsubscribe = repos.exchanges.subscribe((all) => {
    set({ exchanges: all, now: Date.now() });
  });
  repos.partner.start();
}

/**
 * Watch which couple this account belongs to. The listener is the single place
 * pairing takes effect: when it fires with a couple, the real Firestore exchange
 * stack is bound and both devices start seeing the same history. It fires on the
 * inviter's phone too, the moment their partner redeems the code.
 */
function watchCouple(set: SetState, userId: string): void {
  if (!repos.couples) return;
  unsubCouple?.();
  unsubCouple = repos.couples.subscribe(userId, (couple) => {
    const partnerId = couple?.memberIds.find((id) => id !== userId) ?? null;
    set({ couple, myId: userId, partnerId });

    if (couple) {
      repos = bindCouple(repos, couple.id, userId, () => useAppStore.getState().partnerId);
      attachExchanges(set);
    }
  });
}
let unsubscribe: (() => void) | null = null;
let tick: ReturnType<typeof setInterval> | null = null;

export const useAppStore = create<AppState>((set, get) => ({
  hydrated: false,
  mode: repos.mode,
  user: null,
  authStatus: 'restoring',
  authError: null,
  googleConfigured: false,
  couple: null,
  pairError: null,
  myId: ME,
  partnerId: PARTNER,
  exchanges: [],
  packs: [],
  cards: [],
  grenades: [],
  categories: [],
  settings: defaultSettings,
  now: Date.now(),

  async init() {
    if (initialized) return;
    initialized = true;

    const [settings, packs, categories, user] = await Promise.all([
      getJSON<Settings>(asyncStorageKV, SETTINGS_KEY, defaultSettings),
      repos.packs.listPacks(),
      repos.packs.listCategories(),
      repos.auth.restore(),
    ]);
    set({
      settings: { ...defaultSettings, ...settings },
      packs,
      cards: toCards(packs, pairSequences, grenades),
      grenades,
      categories,
      user,
      authStatus: user ? 'signed_in' : 'signed_out',
      googleConfigured: repos.auth.isGoogleConfigured(),
    });

    attachExchanges(set);
    if (repos.mode === 'firebase' && user) watchCouple(set, user.id);
    tick = setInterval(() => set({ now: Date.now() }), 5000);
    set({ hydrated: true });
  },

  async signInWithGoogle() {
    if (get().authStatus === 'signing_in') return; // ignore double-taps
    set({ authStatus: 'signing_in', authError: null });
    try {
      const user = await repos.auth.signInWithGoogle();
      set({ user, authStatus: 'signed_in', authError: null });
      if (repos.mode === 'firebase') watchCouple(set, user.id);
    } catch (err) {
      // Backing out of the consent screen is a normal outcome, not an error.
      const cancelled = err instanceof SignInCancelledError;
      set({
        authStatus: get().user ? 'signed_in' : 'signed_out',
        authError: cancelled ? null : errorMessage(err),
      });
    }
  },

  async continueAsGuest() {
    set({ authStatus: 'signing_in', authError: null });
    try {
      const user = await repos.auth.continueAsGuest();
      set({ user, authStatus: 'signed_in', authError: null });
      if (repos.mode === 'firebase') watchCouple(set, user.id);
    } catch (err) {
      set({ authStatus: 'signed_out', authError: errorMessage(err) });
    }
  },

  async signOut() {
    await repos.auth.signOut();
    unsubCouple?.();
    unsubCouple = null;
    if (repos.mode === 'firebase') {
      // Drop the couple-bound exchange stack; the next account gets its own.
      repos = createFirebaseRepositories();
      attachExchanges(set);
    }
    // In local mode exchanges stay on the device; only the session goes.
    set({
      user: null,
      authStatus: 'signed_out',
      authError: null,
      couple: null,
      partnerId: repos.mode === 'firebase' ? null : PARTNER,
    });
  },

  async createInvite() {
    const { user } = get();
    if (!user || !repos.couples) throw new Error('Sign in before inviting your partner.');
    set({ pairError: null });
    try {
      const invite = await repos.couples.createInvite(user.id);
      return invite.code;
    } catch (err) {
      set({ pairError: errorMessage(err) });
      throw err;
    }
  },

  async redeemInvite(code) {
    const { user } = get();
    if (!user || !repos.couples) throw new Error('Sign in before pairing.');
    set({ pairError: null });
    try {
      await repos.couples.redeemInvite(user.id, code);
      // The couple listener does the rest: it fires, binds the exchange stack,
      // and both phones land on the same shared history.
    } catch (err) {
      set({ pairError: errorMessage(err) });
      throw err;
    }
  },

  clearPairError() {
    set({ pairError: null });
  },

  clearAuthError() {
    set({ authError: null });
  },

  async ask(input) {
    const now = Date.now();
    const exchange: Exchange = {
      id: newId(),
      coupleId: get().couple?.id ?? LOCAL_COUPLE,
      askerId: get().myId,
      responderId: get().partnerId ?? PARTNER,
      question: {
        questionId: input.questionId,
        categoryId: input.categoryId,
        text: input.text,
        isCustom: input.isCustom,
        parts: input.parts,
        grenadeId: input.grenadeId,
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

  // One answer per person, however many prompts the card carries. `text` stays
  // the first part so anything rendering a single answer keeps working.
  async answer(exchangeId, texts) {
    await repos.exchanges.submitAnswer(exchangeId, {
      authorId: get().myId,
      text: texts[0] ?? '',
      texts: texts.length > 1 ? texts : null,
      answeredAt: Date.now(),
    });
  },

  // Declining is submitted exactly like an answer, because it is one: same
  // guards, same count, same effect on the reveal.
  async pass(exchangeId) {
    await repos.exchanges.submitAnswer(exchangeId, {
      authorId: get().myId,
      text: '',
      texts: null,
      answeredAt: Date.now(),
      passed: true,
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

  async setGrenadesEnabled(on) {
    const settings = { ...get().settings, grenadesEnabled: on };
    set({ settings });
    await setJSON(asyncStorageKV, SETTINGS_KEY, settings);
  },

}));

// test/hot-reload hygiene
export function teardownAppStore() {
  unsubscribe?.();
  unsubscribe = null;
  unsubCouple?.();
  unsubCouple = null;
  if (tick) clearInterval(tick);
  tick = null;
  repos.partner.stop();
  initialized = false;
}
