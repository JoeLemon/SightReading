import { useState, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { getStorageProvider } from './index';
import type { StageData } from './types';

/**
 * 把当前题库/关卡数据保存到本地数据库（IndexedDB）。
 *
 * 教师端的「保存到本地」按钮走这里；日常编辑本来也会随 zustand persist
 * 自动落盘，这个按钮是给用户一个明确的手动存档点。
 */
export function usePublish() {
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [error, setError] = useState<string>('');

  const publish = useCallback(async () => {
    const provider = getStorageProvider();
    if (!provider) {
      setStatus('error');
      setError('本地存储不可用。');
      return;
    }

    setStatus('saving');
    setError('');

    try {
      const state = useAppStore.getState();
      const data: StageData = {
        slicesPool: state.slicesPool,
        customStages: state.customStages,
        adventureStages: state.adventureStages,
        updatedAt: new Date().toISOString(),
      };

      await provider.save(data);
      useAppStore.setState({ lastSyncError: null });
      setStatus('success');

      setTimeout(() => setStatus('idle'), 3000);
    } catch (e) {
      setStatus('error');
      setError(e instanceof Error && e.message ? e.message : '未知错误');
    }
  }, []);

  return { publish, status, error };
}

/**
 * 启动时从本地数据库载入题库/关卡数据（学生端 / 教师端共用）。
 *
 * 注意：persist 现在是异步的（IndexedDB），必须先等 rehydrate 完成，
 * 否则会把「还没读出来」误判成「本地空数据」而重新灌种子数据，
 * 甚至覆盖掉用户刚保存的内容。
 */
export function useFetchRemote() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [error, setError] = useState<string>('');

  const fetchRemote = useCallback(async () => {
    const provider = getStorageProvider();
    if (!provider) return;

    await waitForHydration();

    // 本地 store 已有数据则跳过，避免覆盖未保存的编辑。
    if (useAppStore.getState().slicesPool.length > 0) {
      return;
    }

    setStatus('loading');
    setError('');

    try {
      await useAppStore.getState().loadFromRemote();
      const syncErr = useAppStore.getState().lastSyncError;
      if (syncErr) {
        setStatus('error');
        setError(syncErr);
      } else {
        const pool = useAppStore.getState().slicesPool;
        setStatus(pool.length > 0 ? 'success' : 'idle');
      }
    } catch (e) {
      setStatus('error');
      setError(e instanceof Error && e.message ? e.message : '读取本地数据失败');
    }
  }, []);

  return { fetchRemote, status, error };
}

/** 等待 zustand persist 完成一次 rehydrate。 */
function waitForHydration(): Promise<void> {
  if (useAppStore.persist.hasHydrated()) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const unsubscribe = useAppStore.persist.onFinishHydration(() => {
      unsubscribe();
      resolve();
    });
  });
}
