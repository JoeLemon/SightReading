import { kvGet, kvSet } from './localDb';
import type { StateStorage } from 'zustand/middleware';

/**
 * zustand persist 的存储适配器：把整个应用状态写进本地数据库（IndexedDB）。
 *
 * 为什么不用 localStorage：题库、主线关卡里可能内嵌学习指导图片（data URL），
 * 加上做题记录和自定义关卡，很容易超过 localStorage 的 ~5MB 上限；
 * IndexedDB 容量大得多，且不会在读写时阻塞主线程。
 *
 * 兼容：上一版把状态存在 localStorage 的同一个键里，第一次读取时会自动迁移。
 */
export const indexedDbStateStorage: StateStorage = {
  async getItem(name: string): Promise<string | null> {
    const stored = await kvGet<string>(name);
    if (typeof stored === 'string') return stored;

    // 迁移旧版本地数据（localStorage → 本地数据库）。
    try {
      const legacy = localStorage.getItem(name);
      if (legacy) {
        await kvSet(name, legacy);
        localStorage.removeItem(name);
        return legacy;
      }
    } catch {
      // 隐私模式等场景下 localStorage 不可用，忽略即可。
    }
    return null;
  },

  async setItem(name: string, value: string): Promise<void> {
    await kvSet(name, value);
  },

  async removeItem(name: string): Promise<void> {
    await kvSet(name, null);
  },
};
