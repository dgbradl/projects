import { getJSON, setJSON, type KeyValueStore } from '@/data/local/storage';
import type { StoredSession, User } from '@/domain/types';

export const SESSION_KEY = 'htt:auth:session';

/**
 * Persists the signed-in account across launches. Holds the profile only —
 * never the id_token (see the note on StoredSession).
 */
export class SessionStore {
  constructor(private readonly kv: KeyValueStore) {}

  async read(): Promise<StoredSession | null> {
    const stored = await getJSON<StoredSession | null>(this.kv, SESSION_KEY, null);
    // Guard against a partially-written or hand-edited record.
    if (!stored?.user?.id || !stored.user.provider) return null;
    return stored;
  }

  async write(user: User, signedInAt: number): Promise<StoredSession> {
    const session: StoredSession = { user, signedInAt };
    await setJSON(this.kv, SESSION_KEY, session);
    return session;
  }

  async clear(): Promise<void> {
    await this.kv.removeItem(SESSION_KEY);
  }
}
