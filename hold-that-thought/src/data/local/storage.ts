// Minimal KV abstraction so the data layer is testable with an in-memory stub.
// (The AsyncStorage-backed implementation lives in asyncStorageKV.ts so this
// module stays free of react-native imports and runs under plain vitest.)
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export function memoryKV(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    async getItem(key) {
      return map.has(key) ? map.get(key)! : null;
    },
    async setItem(key, value) {
      map.set(key, value);
    },
    async removeItem(key) {
      map.delete(key);
    },
  };
}

export async function getJSON<T>(kv: KeyValueStore, key: string, fallback: T): Promise<T> {
  try {
    const raw = await kv.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function setJSON(kv: KeyValueStore, key: string, value: unknown): Promise<void> {
  await kv.setItem(key, JSON.stringify(value));
}
