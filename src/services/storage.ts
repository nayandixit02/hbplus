import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const CHUNK_SIZE = 1800;
const CHUNK_COUNT_SUFFIX = '__chunks';
const memoryFallback = new Map<string, string>();

function hasWebLocalStorage(): boolean {
  try {
    return (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof window.localStorage !== 'undefined'
    );
  } catch {
    return false;
  }
}

async function setSecureItemChunked(key: string, value: string): Promise<void> {
  await removeSecureItemChunked(key);

  if (value.length <= CHUNK_SIZE) {
    await SecureStore.setItemAsync(key, value);
    return;
  }

  const totalChunks = Math.ceil(value.length / CHUNK_SIZE);
  for (let i = 0; i < totalChunks; i += 1) {
    const chunk = value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
    await SecureStore.setItemAsync(`${key}__chunk_${i}`, chunk);
  }
  await SecureStore.setItemAsync(`${key}${CHUNK_COUNT_SUFFIX}`, String(totalChunks));
}

async function getSecureItemChunked(key: string): Promise<string | null> {
  const countStr = await SecureStore.getItemAsync(`${key}${CHUNK_COUNT_SUFFIX}`);
  if (!countStr) {
    return SecureStore.getItemAsync(key);
  }

  const totalChunks = Number.parseInt(countStr, 10);
  if (!Number.isFinite(totalChunks) || totalChunks <= 0) {
    return null;
  }

  const chunks: string[] = [];
  for (let i = 0; i < totalChunks; i += 1) {
    const chunk = await SecureStore.getItemAsync(`${key}__chunk_${i}`);
    if (chunk === null) {
      return null;
    }
    chunks.push(chunk);
  }
  return chunks.join('');
}

async function removeSecureItemChunked(key: string): Promise<void> {
  const countStr = await SecureStore.getItemAsync(`${key}${CHUNK_COUNT_SUFFIX}`);
  if (countStr) {
    const totalChunks = Number.parseInt(countStr, 10);
    if (Number.isFinite(totalChunks) && totalChunks > 0) {
      for (let i = 0; i < totalChunks; i += 1) {
        await SecureStore.deleteItemAsync(`${key}__chunk_${i}`);
      }
    }
    await SecureStore.deleteItemAsync(`${key}${CHUNK_COUNT_SUFFIX}`);
  }
  await SecureStore.deleteItemAsync(key);
}

/**
 * Cross-platform storage adapter used by Supabase Auth & sandbox session persistence.
 * Uses encrypted SecureStore (with chunking) on iOS/Android and localStorage on Web.
 */
export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      if (hasWebLocalStorage()) {
        return window.localStorage.getItem(key);
      }
      return memoryFallback.get(key) ?? null;
    }

    try {
      return await getSecureItemChunked(key);
    } catch {
      return memoryFallback.get(key) ?? null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      if (hasWebLocalStorage()) {
        window.localStorage.setItem(key, value);
        return;
      }
      memoryFallback.set(key, value);
      return;
    }

    try {
      await setSecureItemChunked(key, value);
    } catch {
      memoryFallback.set(key, value);
    }
  },

  async removeItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      if (hasWebLocalStorage()) {
        window.localStorage.removeItem(key);
      }
      memoryFallback.delete(key);
      return;
    }

    try {
      await removeSecureItemChunked(key);
    } catch {
      memoryFallback.delete(key);
    }
  },
};
