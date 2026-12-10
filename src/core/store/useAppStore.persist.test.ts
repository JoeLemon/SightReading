import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from './useAppStore';
import { kvGet, kvSet, resetLocalDb } from '../db/localDb';

const STORE_KEY = 'sight-reading-v2-store';

function persisted(unlockAllStages: boolean): string {
  return JSON.stringify({ state: { unlockAllStages }, version: 0 });
}

describe('useAppStore persist — 状态写进本地数据库（IndexedDB）', () => {
  beforeEach(async () => {
    resetLocalDb();
    localStorage.clear();
    await kvSet(STORE_KEY, null);
  });

  it('persist 的存储后端是 IndexedDB，而不是 localStorage', async () => {
    useAppStore.setState({ unlockAllStages: true });
    // persist 的写入是异步的，等一个宏任务。
    await new Promise(resolve => setTimeout(resolve, 50));

    const stored = await kvGet<string>(STORE_KEY);
    expect(stored).not.toBeNull();

    const parsed = typeof stored === 'string' ? JSON.parse(stored) : stored;
    expect(parsed.state.unlockAllStages).toBe(true);

    // 不再往 localStorage 里写整份 store
    expect(localStorage.getItem(STORE_KEY)).toBeNull();
  });

  it('rehydrate 能从本地数据库把状态读回来', async () => {
    await kvSet(STORE_KEY, persisted(true));

    await useAppStore.persist.rehydrate();

    expect(useAppStore.getState().unlockAllStages).toBe(true);
  });

  it('旧版 localStorage 里的 store 会自动迁移进本地数据库', async () => {
    localStorage.setItem(STORE_KEY, persisted(true));

    await useAppStore.persist.rehydrate();

    expect(useAppStore.getState().unlockAllStages).toBe(true);
    expect(localStorage.getItem(STORE_KEY)).toBeNull();
    expect(await kvGet<string>(STORE_KEY)).not.toBeNull();
  });
});
