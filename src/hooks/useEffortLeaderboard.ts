import { useMemo, useState } from 'react';
import { useAuth } from '../core/auth/AuthProvider';
import { useAppStore } from '../core/store/useAppStore';

export interface LeaderboardEntry {
  userId: string;
  nickname: string;
  totalPracticeCount: number;
  rank: number;
}

interface UseEffortLeaderboardResult {
  entries: LeaderboardEntry[];
  currentUserEntry: LeaderboardEntry | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * 本地榜单：只统计本机当前学员近 7 天的做题总数。
 * （本地版没有多用户，排行榜退化为个人努力值。）
 *
 * 数据直接来自 store 的 practiceRecords，做题后会自动刷新，
 * 不需要重新请求，因此 loading 恒为 false、retry 保留为空操作以兼容旧接口。
 */
export function useEffortLeaderboard(): UseEffortLeaderboardResult {
  const { user, profile } = useAuth();
  const practiceRecords = useAppStore((state) => state.practiceRecords);
  // 惰性初始化只取一次「现在」，避免在渲染过程中反复调用 Date.now()。
  const [now] = useState(() => Date.now());

  const entry = useMemo<LeaderboardEntry | null>(() => {
    if (!user) return null;

    const sevenDaysAgo = now - SEVEN_DAYS_MS;
    const count = practiceRecords.filter((record) => {
      if (record.userId !== user.id) return false;
      const timestamp = Date.parse(record.createdAt);
      return Number.isFinite(timestamp) && timestamp >= sevenDaysAgo;
    }).length;

    return {
      userId: user.id,
      nickname: profile?.nickname ?? '本地学员',
      totalPracticeCount: count,
      rank: 1,
    };
  }, [practiceRecords, user, profile, now]);

  return {
    entries: entry ? [entry] : [],
    currentUserEntry: entry,
    loading: false,
    error: null,
    retry: retryNoop,
  };
}

function retryNoop() {
  // 本地数据是同步派生的，无需重新加载。
}
