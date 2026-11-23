// Safe universal storage adapter with web/native fallback
const inMemoryStore = new Map<string, string>();

let NativeAsyncStorage: any = null;
try {
  // Optional require if installed
  NativeAsyncStorage = require('@react-native-async-storage/async-storage').default;
} catch {
  // Use in-memory / localStorage fallback
}

export const Storage = {
  async getItem(key: string): Promise<string | null> {
    if (NativeAsyncStorage) {
      try {
        return await NativeAsyncStorage.getItem(key);
      } catch {}
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
    return inMemoryStore.get(key) || null;
  },

  async setItem(key: string, value: string): Promise<void> {
    if (NativeAsyncStorage) {
      try {
        await NativeAsyncStorage.setItem(key, value);
        return;
      } catch {}
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
      return;
    }
    inMemoryStore.set(key, value);
  },

  async removeItem(key: string): Promise<void> {
    if (NativeAsyncStorage) {
      try {
        await NativeAsyncStorage.removeItem(key);
        return;
      } catch {}
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
      return;
    }
    inMemoryStore.delete(key);
  },
};

export default Storage;
