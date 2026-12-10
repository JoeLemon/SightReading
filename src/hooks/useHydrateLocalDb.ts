import { useEffect } from 'react';
import { useAppStore } from '../core/store/useAppStore';

/**
 * 应用启动时把做题记录从本地数据库（IndexedDB）读回内存。
 *
 * 界面上的排行榜等地方需要同步读取 practiceRecords，
 * 而 IndexedDB 是异步的，所以在布局层挂载时统一 hydrate 一次。
 */
export function useHydrateLocalDb(): void {
  const hydratePracticeRecords = useAppStore((state) => state.hydratePracticeRecords);

  useEffect(() => {
    void hydratePracticeRecords();
  }, [hydratePracticeRecords]);
}
