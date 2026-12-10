import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import seed from '../../../public/stages-local-test.json';
import { LOCAL_STAGE_DATA_KEY, LocalStorageProvider, normalizeStageData } from './LocalStorageProvider';
import { kvGet, kvSet, replacePracticeRecords, resetLocalDb } from '../db/localDb';
import type { StageData } from './types';

beforeEach(async () => {
  resetLocalDb();
  localStorage.clear();
  // 清空做题记录与题库快照，保证用例之间互不影响。
  await replacePracticeRecords([]);
  await kvSet(LOCAL_STAGE_DATA_KEY, null);
});

describe('LocalStorageProvider / 种子数据归一化', () => {
  it('把旧版 type 字段的种子数据转换成带 module 的 slice', () => {
    const data = normalizeStageData(seed);
    expect(data).not.toBeNull();

    const pool = data!.slicesPool;
    expect(pool).toHaveLength(25);

    // 每条都必须有合法 module，且不再残留旧 type 字段
    for (const slice of pool) {
      expect(['notes', 'symbols', 'theory', 'patterns']).toContain(slice.module);
      expect(slice).not.toHaveProperty('type');
    }

    const notes = pool.filter((s) => s.module === 'notes');
    const symbols = pool.filter((s) => s.module === 'symbols');
    expect(notes).toHaveLength(10);
    expect(symbols).toHaveLength(15);
    expect(notes[0].id).toBe('A_001_C4');
    expect(symbols[0].id).toBe('B_001_f');
  });

  it('拒绝没有 slicesPool 的数据', () => {
    expect(normalizeStageData(null)).toBeNull();
    expect(normalizeStageData({ customStages: [] })).toBeNull();
  });
});

describe('LocalStorageProvider / 本地数据库读写', () => {
  const payload: StageData = {
    slicesPool: [
      { id: 'note_C4', module: 'notes', content: { pitch: 'C4', raw: 'C4' }, difficulty: 1 },
    ],
    customStages: [],
    adventureStages: [],
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  it('save() 写入本地数据库，load() 能读回', async () => {
    const provider = new LocalStorageProvider();
    await provider.save(payload);

    const stored = await kvGet<StageData>(LOCAL_STAGE_DATA_KEY);
    expect(stored?.slicesPool).toHaveLength(1);

    const loaded = await provider.load();
    expect(loaded?.slicesPool[0].id).toBe('note_C4');
    expect(loaded?.slicesPool[0].module).toBe('notes');
  });

  it('旧版 localStorage 数据会被读取并迁移进本地数据库', async () => {
    localStorage.setItem(LOCAL_STAGE_DATA_KEY, JSON.stringify(payload));

    const provider = new LocalStorageProvider();
    const loaded = await provider.load();
    expect(loaded?.slicesPool).toHaveLength(1);

    // 迁移后数据库里也有了同样的数据
    const migrated = await kvGet<StageData>(LOCAL_STAGE_DATA_KEY);
    expect(migrated?.slicesPool[0].id).toBe('note_C4');
  });
});
