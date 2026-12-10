import { useMemo } from 'react';
import { useAppStore } from '../core/store/useAppStore';
import type { PracticeRecord } from '../core/store/useAppStore';

export type QuizModule = 'notes' | 'symbols' | 'theory' | 'patterns';

export interface UserSliceStatsRecord {
  quizId: string;
  module: QuizModule;
  displayLabel: string;
  totalCount: number;
  correctCount: number;
  wrongCount: number;
  errorRate: number;
  lastPracticedAt: string | null;
}

const MODULE_LABELS: Record<QuizModule, string> = {
  notes: '单音',
  symbols: '记号',
  theory: '音程',
  patterns: '音型',
};

function moduleLabel(module: string): string {
  return MODULE_LABELS[module as QuizModule] ?? module;
}

const SYMBOL_MAP: Record<string, string> = {
  p: 'Piano (弱)', pp: 'Pianissimo (很弱)', ppp: 'Pianississimo (极弱)',
  f: 'Forte (强)', ff: 'Fortissimo (很强)', fff: 'Fortississimo (极强)',
  mp: 'Mezzo Piano (中弱)', mf: 'Mezzo Forte (中强)',
  cresc: 'Crescendo (渐强)', decresc: 'Decrescendo (渐弱)',
  dim: 'Diminuendo (渐弱)', sfz: 'Sforzando (突强)',
  fp: 'Forte Piano (强后弱)', fz: 'Forzando (突强)',
};

/**
 * Parse quiz content JSONB into a human-readable label based on module type.
 */
function parseQuizContent(module: QuizModule, content: Record<string, unknown>): string {
  switch (module) {
    case 'notes':
      return (content.raw as string) || (content.pitch as string) || '?';
    case 'symbols': {
      const answer = content.answer as string | undefined;
      if (answer) return answer;
      const raw = (content.raw as string) || (content.symbol as string) || '';
      return SYMBOL_MAP[raw] || raw || '?';
    }
    case 'theory':
      return (content.theory as string) || (content.raw as string) || '?';
    case 'patterns':
      return (content.raw as string) || (content.pattern as string) || '?';
    default:
      return '?';
  }
}

interface RawQuizStat {
  quizId: string;
  totalCount: number;
  correctCount: number;
  wrongCount: number;
  lastPracticedAt: string | null;
}

/** 把本地做题记录聚合成按 quizId 分组的统计（与旧版远端统计同构）。 */
function aggregateRecords(records: PracticeRecord[]): RawQuizStat[] {
  const grouped = new Map<string, RawQuizStat>();
  // 记录最新在前，按时间正序遍历可让 lastPracticedAt 落在最新一条上。
  for (const record of [...records].reverse()) {
    const existing = grouped.get(record.quizId);
    if (existing) {
      existing.totalCount += 1;
      if (record.isCorrect) existing.correctCount += 1;
      else existing.wrongCount += 1;
      existing.lastPracticedAt = record.createdAt;
      continue;
    }
    grouped.set(record.quizId, {
      quizId: record.quizId,
      totalCount: 1,
      correctCount: record.isCorrect ? 1 : 0,
      wrongCount: record.isCorrect ? 0 : 1,
      lastPracticedAt: record.createdAt,
    });
  }
  return [...grouped.values()];
}

interface UseUserSliceStatsResult {
  data: UserSliceStatsRecord[];
  totalCount: number;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

/**
 * 本地版做题统计：直接由 store 里的 practiceRecords 派生。
 * 新增做题后自动刷新，不需要网络请求。
 */
export function useUserSliceStats(page?: number, pageSize?: number): UseUserSliceStatsResult {
  const practiceRecords = useAppStore((state) => state.practiceRecords);
  const slicesPool = useAppStore((state) => state.slicesPool);

  const allRecords = useMemo<UserSliceStatsRecord[]>(() => {
    const stats = aggregateRecords(practiceRecords);
    if (stats.length === 0) return [];

    const sliceMap = new Map(slicesPool.map((slice) => [slice.id, slice]));

    const records: UserSliceStatsRecord[] = stats.map((row) => {
      const totalCount = row.totalCount ?? 0;
      const wrongCount = row.wrongCount ?? 0;
      const errorRate = totalCount > 0 ? wrongCount / totalCount : 0;

      // 练习模式 quizId 形如 prac_<module>_<content>
      if (row.quizId.startsWith('prac_')) {
        const parts = row.quizId.split('_');
        const module = (parts[1] || 'notes') as QuizModule;
        const contentKey = parts.slice(2).join('_');
        return {
          quizId: row.quizId,
          module,
          displayLabel: `[${moduleLabel(module)}·练习] ${contentKey}`,
          totalCount,
          correctCount: row.correctCount ?? 0,
          wrongCount,
          errorRate,
          lastPracticedAt: row.lastPracticedAt,
        };
      }

      const slice = sliceMap.get(row.quizId);
      const module: QuizModule = (slice?.module as QuizModule) ?? 'notes';
      const content = (slice?.content ?? {}) as unknown as Record<string, unknown>;
      const displayLabel = slice
        ? `[${moduleLabel(module)}] ${parseQuizContent(module, content)}`
        : row.quizId;

      return {
        quizId: row.quizId,
        module,
        displayLabel,
        totalCount,
        correctCount: row.correctCount ?? 0,
        wrongCount,
        errorRate,
        lastPracticedAt: row.lastPracticedAt,
      };
    });

    // 错误率高的排在前面，其次做题量大的靠前。
    records.sort((a, b) => {
      if (b.errorRate !== a.errorRate) return b.errorRate - a.errorRate;
      return b.totalCount - a.totalCount;
    });

    return records;
  }, [practiceRecords, slicesPool]);

  // Client-side pagination (optional — if page/pageSize not provided, return all)
  const totalCount = allRecords.length;
  const data = (page && pageSize)
    ? allRecords.slice((page - 1) * pageSize, (page - 1) * pageSize + pageSize)
    : allRecords;

  return { data, totalCount, loading: false, error: null, retry: retryNoop };
}

function retryNoop() {
  // 本地数据是同步派生的，无需重新加载。
}
