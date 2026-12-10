import type { PracticeRecord } from '../store/useAppStore';

/**
 * 本地数据库（IndexedDB）。
 *
 * 为什么不用 localStorage：localStorage 只有 ~5MB 且是同步阻塞的，
 * 做题记录会随练习不断增长，学习指导里的图片（data URL）体积也很大，
 * 很容易把 localStorage 撑爆。IndexedDB 容量大、异步、可建索引分页。
 *
 * 在没有任何 IndexedDB 支持的环境（例如部分测试环境）下，
 * 会自动退化为 localStorage 实现，保证接口始终可用。
 */

export const DB_NAME = 'sightreading-local-db';
export const DB_VERSION = 1;
export const RECORDS_STORE = 'practice_records';
export const KV_STORE = 'kv';

const FALLBACK_RECORDS_KEY = 'sightreading-fallback:records';
const FALLBACK_KV_PREFIX = 'sightreading-fallback:kv:';

let dbPromise: Promise<IDBDatabase | null> | null = null;

export function isIndexedDbAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch {
    return false;
  }
}

function openDb(): Promise<IDBDatabase | null> {
  if (!isIndexedDbAvailable()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch {
      resolve(null);
      return;
    }

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(RECORDS_STORE)) {
        const store = db.createObjectStore(RECORDS_STORE, { keyPath: 'id' });
        store.createIndex('by_created_at', 'createdAt');
        store.createIndex('by_quiz', 'quizId');
      }
      if (!db.objectStoreNames.contains(KV_STORE)) {
        db.createObjectStore(KV_STORE, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });

  return dbPromise;
}

/** 关闭并重置连接（测试用）。 */
export function resetLocalDb(): void {
  dbPromise = null;
}

function readFallbackRecords(): PracticeRecord[] {
  try {
    const raw = localStorage.getItem(FALLBACK_RECORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PracticeRecord[]) : [];
  } catch {
    return [];
  }
}

function writeFallbackRecords(records: PracticeRecord[]): void {
  try {
    localStorage.setItem(FALLBACK_RECORDS_KEY, JSON.stringify(records));
  } catch {
    // 忽略：极端情况下存不下也不该让答题流程崩掉。
  }
}

function sortDesc(records: PracticeRecord[]): PracticeRecord[] {
  return [...records].sort((a, b) => b.id - a.id);
}

// ── 做题记录 ──────────────────────────────────────────────

export async function addPracticeRecord(record: PracticeRecord): Promise<void> {
  const db = await openDb();
  if (!db) {
    writeFallbackRecords(sortDesc([record, ...readFallbackRecords()]));
    return;
  }
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(RECORDS_STORE, 'readwrite');
      tx.objectStore(RECORDS_STORE).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } catch (error) {
    console.error('[localDb] 写入做题记录失败：', error);
  }
}

export async function getAllPracticeRecords(): Promise<PracticeRecord[]> {
  const db = await openDb();
  if (!db) return sortDesc(readFallbackRecords());
  try {
    const rows = await new Promise<PracticeRecord[]>((resolve, reject) => {
      const tx = db.transaction(RECORDS_STORE, 'readonly');
      const request = tx.objectStore(RECORDS_STORE).getAll();
      request.onsuccess = () => resolve(request.result as PracticeRecord[]);
      request.onerror = () => reject(request.error);
    });
    return sortDesc(rows);
  } catch (error) {
    console.error('[localDb] 读取做题记录失败：', error);
    return [];
  }
}

export async function replacePracticeRecords(records: PracticeRecord[]): Promise<void> {
  const db = await openDb();
  if (!db) {
    writeFallbackRecords(sortDesc(records));
    return;
  }
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(RECORDS_STORE, 'readwrite');
      const store = tx.objectStore(RECORDS_STORE);
      store.clear();
      records.forEach((record) => store.put(record));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } catch (error) {
    console.error('[localDb] 覆盖做题记录失败：', error);
  }
}

/** 只保留最新的 `limit` 条记录，返回保留后的列表。 */
export async function trimPracticeRecords(limit: number): Promise<void> {
  const all = await getAllPracticeRecords();
  if (all.length <= limit) return;
  await replacePracticeRecords(all.slice(0, limit));
}

// ── 通用键值存储（题库快照等） ────────────────────────────

export async function kvGet<T>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) {
    try {
      const raw = localStorage.getItem(FALLBACK_KV_PREFIX + key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
  try {
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(KV_STORE, 'readonly');
      const request = tx.objectStore(KV_STORE).get(key);
      request.onsuccess = () => {
        const row = request.result as { key: string; value: T } | undefined;
        resolve(row ? row.value : null);
      };
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error(`[localDb] 读取键 ${key} 失败：`, error);
    return null;
  }
}

export async function kvSet<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  if (!db) {
    localStorage.setItem(FALLBACK_KV_PREFIX + key, JSON.stringify(value));
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(KV_STORE, 'readwrite');
    tx.objectStore(KV_STORE).put({ key, value, updatedAt: new Date().toISOString() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** 统计当前本地数据库里的做题记录条数（用于界面展示）。 */
export async function countPracticeRecords(): Promise<number> {
  return (await getAllPracticeRecords()).length;
}
