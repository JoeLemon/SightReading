import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  addPracticeRecord,
  countPracticeRecords,
  getAllPracticeRecords,
  isIndexedDbAvailable,
  kvGet,
  kvSet,
  replacePracticeRecords,
  resetLocalDb,
  trimPracticeRecords,
} from './localDb';
import type { PracticeRecord } from '../store/useAppStore';

function makeRecord(id: number, overrides: Partial<PracticeRecord> = {}): PracticeRecord {
  return {
    id,
    userId: 'local-user',
    stageId: null,
    quizId: `quiz_${id}`,
    module: 'notes',
    isCorrect: id % 2 === 0,
    answeredWrong: null,
    timeSpentMs: 1000,
    createdAt: new Date(2026, 0, id).toISOString(),
    ...overrides,
  };
}

describe('localDb — 本地数据库（做题记录）', () => {
  beforeEach(async () => {
    resetLocalDb();
    localStorage.clear();
    await replacePracticeRecords([]);
  });

  it('测试环境具备 IndexedDB（走真实数据库路径）', () => {
    expect(isIndexedDbAvailable()).toBe(true);
  });

  it('写入后按 id 倒序读回', async () => {
    await addPracticeRecord(makeRecord(1));
    await addPracticeRecord(makeRecord(2));
    await addPracticeRecord(makeRecord(3));

    const records = await getAllPracticeRecords();
    expect(records.map(record => record.id)).toEqual([3, 2, 1]);
    expect(await countPracticeRecords()).toBe(3);
  });

  it('按上限裁剪只保留最新记录', async () => {
    await replacePracticeRecords([makeRecord(1), makeRecord(2), makeRecord(3), makeRecord(4)]);

    await trimPracticeRecords(2);

    const records = await getAllPracticeRecords();
    expect(records.map(record => record.id)).toEqual([4, 3]);
  });

  it('覆盖写入会清空旧数据', async () => {
    await replacePracticeRecords([makeRecord(1), makeRecord(2)]);
    await replacePracticeRecords([makeRecord(9)]);

    const records = await getAllPracticeRecords();
    expect(records.map(record => record.id)).toEqual([9]);
  });

  it('键值仓库可以存取任意快照', async () => {
    await kvSet('snapshot', { slicesPool: [], updatedAt: '2026-01-01T00:00:00.000Z' });

    const value = await kvGet<{ slicesPool: unknown[] }>('snapshot');
    expect(value?.slicesPool).toEqual([]);
    expect(await kvGet('missing')).toBeNull();
  });

  it('无记录时返回空数组而不是抛错', async () => {
    expect(await getAllPracticeRecords()).toEqual([]);
  });
});
