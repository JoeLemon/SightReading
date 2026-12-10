import { kvGet, kvSet } from '../db/localDb';

export interface FeedbackEntry {
  id: string;
  category: 'feature' | 'bug';
  nickname: string;
  content: string;
  status: 'new' | 'read' | 'resolved';
  timestamp: string;
}

interface FeedbackStore {
  entries: FeedbackEntry[];
  lastUpdated: string;
}

export interface FeedbackStorage {
  getAll(): Promise<FeedbackEntry[]>;
  getResolved(): Promise<FeedbackEntry[]>;
  add(entry: { category: 'feature' | 'bug'; nickname: string; content: string }): Promise<{ id: string }>;
  updateStatus(id: string, status: FeedbackEntry['status']): Promise<void>;
  delete(id: string): Promise<void>;
}

const KV_KEY = 'feedback_local';

/**
 * 本地反馈存储：意见反馈直接写进浏览器本地数据库（IndexedDB 的 kv 仓库），
 * 教师端「反馈管理」页面即可在同一台机器上查看和处理。
 */
export class LocalFeedbackStorage implements FeedbackStorage {
  private async readStore(): Promise<FeedbackStore> {
    const stored = await kvGet<FeedbackStore>(KV_KEY);
    if (stored && Array.isArray(stored.entries)) return stored;
    return { entries: [], lastUpdated: new Date().toISOString() };
  }

  private async writeStore(store: FeedbackStore): Promise<void> {
    await kvSet(KV_KEY, { ...store, lastUpdated: new Date().toISOString() });
  }

  async getAll(): Promise<FeedbackEntry[]> {
    return (await this.readStore()).entries;
  }

  async getResolved(): Promise<FeedbackEntry[]> {
    return (await this.readStore()).entries
      .filter(e => e.status === 'resolved')
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  async add(entry: { category: 'feature' | 'bug'; nickname: string; content: string }): Promise<{ id: string }> {
    const id = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const newEntry: FeedbackEntry = {
      id,
      category: entry.category,
      nickname: entry.nickname.trim() || '匿名用户',
      content: entry.content.trim(),
      status: 'new',
      timestamp: new Date().toISOString(),
    };
    const store = await this.readStore();
    store.entries.unshift(newEntry);
    await this.writeStore(store);
    return { id };
  }

  async updateStatus(id: string, status: FeedbackEntry['status']): Promise<void> {
    const store = await this.readStore();
    const entry = store.entries.find(e => e.id === id);
    if (!entry) throw new Error('Feedback not found');
    entry.status = status;
    await this.writeStore(store);
  }

  async delete(id: string): Promise<void> {
    const store = await this.readStore();
    store.entries = store.entries.filter(e => e.id !== id);
    await this.writeStore(store);
  }
}

let instance: Promise<FeedbackStorage> | null = null;

/** 本地版恒使用本地数据库存储。 */
export function getFeedbackStorage(): Promise<FeedbackStorage> {
  if (!instance) {
    instance = Promise.resolve(new LocalFeedbackStorage());
  }
  return instance;
}

/** Reset the singleton (useful for testing). */
export function resetFeedbackStorage(): void {
  instance = null;
}
