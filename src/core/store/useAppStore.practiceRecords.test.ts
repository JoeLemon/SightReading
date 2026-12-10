import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from './useAppStore';
import { getAllPracticeRecords, replacePracticeRecords, resetLocalDb } from '../db/localDb';

const LOCAL_USER_ID = 'local-user';

function resetStore() {
  useAppStore.setState({
    practiceRecords: [],
    adventureCompletionStats: {},
    adventureCompletedStageIds: [],
    studentProgress: { notes: 1, symbols: 1, theory: 1, patterns: 1 },
    unlockAllStages: false,
    lastSyncError: null,
  });
}

describe('useAppStore — 做题记录写进本地数据库', () => {
  beforeEach(async () => {
    resetLocalDb();
    localStorage.clear();
    await replacePracticeRecords([]);
    resetStore();
  });

  it('recordPractice 立即更新内存，并异步落库', async () => {
    useAppStore.getState().recordPractice({
      quizId: 'A_001_C4',
      module: 'notes',
      isCorrect: true,
      answeredWrong: null,
      timeSpentMs: 1200,
    });

    const memory = useAppStore.getState().practiceRecords;
    expect(memory).toHaveLength(1);
    expect(memory[0]).toMatchObject({
      id: 1,
      userId: LOCAL_USER_ID,
      quizId: 'A_001_C4',
      module: 'notes',
      isCorrect: true,
      answeredWrong: null,
      timeSpentMs: 1200,
    });

    await new Promise((resolve) => setTimeout(resolve, 50));
    const stored = await getAllPracticeRecords();
    expect(stored).toHaveLength(1);
    expect(stored[0].quizId).toBe('A_001_C4');
  });

  it('hydratePracticeRecords 把数据库里的记录读回内存', async () => {
    await replacePracticeRecords([
      {
        id: 7,
        userId: LOCAL_USER_ID,
        stageId: null,
        quizId: 'B_001_f',
        module: 'symbols',
        isCorrect: false,
        answeredWrong: 'p',
        timeSpentMs: null,
        createdAt: '2026-02-01T00:00:00.000Z',
      },
    ]);

    await useAppStore.getState().hydratePracticeRecords();

    expect(useAppStore.getState().practiceRecords).toHaveLength(1);
    expect(useAppStore.getState().practiceRecords[0].id).toBe(7);
  });

  it('fetchPracticeRecords / fetchUserQuizStats 从本地数据派生', async () => {
    const store = useAppStore.getState();
    store.recordPractice({ quizId: 'A_001_C4', module: 'notes', isCorrect: true });
    store.recordPractice({ quizId: 'A_001_C4', module: 'notes', isCorrect: false });
    store.recordPractice({ quizId: 'A_002_D4', module: 'notes', isCorrect: true });
    await new Promise((resolve) => setTimeout(resolve, 50));

    const records = await useAppStore.getState().fetchPracticeRecords({ limit: 10 });
    expect(records).toHaveLength(3);

    const correctOnly = await useAppStore.getState().fetchPracticeRecords({ isCorrect: true });
    expect(correctOnly).toHaveLength(2);

    const stats = await useAppStore.getState().fetchUserQuizStats();
    const item = stats.find(stat => stat.quizId === 'A_001_C4');
    expect(item).toMatchObject({ totalCount: 2, correctCount: 1, wrongCount: 1 });
  });

  it('关卡完成统计与解锁开关都保存在 store 里', () => {
    useAppStore.getState().completeAdventureStage('adv_1', {
      correctCount: 8,
      wrongCount: 2,
      timeSpentSec: 60,
      passed: true,
      stageVersion: 2,
    });

    const state = useAppStore.getState();
    expect(state.adventureCompletedStageIds).toContain('adv_1');
    expect(state.adventureCompletionStats.adv_1).toMatchObject({ attemptCount: 1, bestScore: 80, passed: true });

    state.setUnlockAllStages(true);
    expect(useAppStore.getState().unlockAllStages).toBe(true);
  });
});
