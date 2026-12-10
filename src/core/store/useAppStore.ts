import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { getGrandStaffPlacement } from '../engine/pitchUtils';
import type { StaffPlacement } from '../engine/pitchUtils';
import { LOCAL_NICKNAME, LOCAL_USER_ID } from '../auth/localIdentity';
import { getStorageProvider } from '../storage';
import {
  addPracticeRecord,
  getAllPracticeRecords,
  replacePracticeRecords,
  trimPracticeRecords,
} from '../db/localDb';
import { indexedDbStateStorage } from '../db/zustandStorage';

/** 本地版最多保留的做题记录条数，避免数据库无限增长。 */
const PRACTICE_RECORDS_LIMIT = 5000;

// ── Content Types ────────────────────────────────────────────
/** 单音题目 content */
export interface NoteContent {
  pitch: string;
  raw: string;
  placement: StaffPlacement;
  options?: string[];
}

/** 音乐符号题目 content */
export interface SymbolContent {
  symbol: string;
  answer: string;
  options?: string[];
}

/** 双音/音程题目 content */
export interface IntervalContent {
  noteA: string;
  noteB: string;
  theory: string;
  placement: StaffPlacement;
  raw: string;
  options?: string[];
}

/** 音型题目 content（支持和弦识别子类型） */
export interface PatternContent {
  pattern: string;
  raw: string;
  notes?: string[];
  options?: string[];

  // 和弦识别专用（可选，存在时标记为和弦题）
  chordType?: 'chord';
  chordName?: string;       // 和弦答案，如 'C Major'
  inversion?: string;       // 'root' | '1st' | '2nd' | '3rd' | ''
  displayMode?: 'block' | 'arpeggio';
}

export type SliceContent = NoteContent | SymbolContent | IntervalContent | PatternContent;

export interface Slice {
  id: string;
  module: 'notes' | 'symbols' | 'theory' | 'patterns';
  content: SliceContent;
  difficulty: number;
  createdAt?: number;
}


/** True when two slices represent the same question (after placement resolution). */
export function areSlicesDuplicate(a: Slice, b: Slice): boolean {
  const aContent = a.content as unknown as Record<string, unknown>;
  const bContent = b.content as unknown as Record<string, unknown>;
  const keyA = aContent.raw || aContent.symbol || aContent.theory || aContent.pattern;
  const keyB = bContent.raw || bContent.symbol || bContent.theory || bContent.pattern;
  if (a.module !== b.module || keyA !== keyB) return false;
  if (a.module === 'notes') {
    const pa = aContent.placement || getGrandStaffPlacement((aContent.pitch as string) || (aContent.raw as string));
    const pb = bContent.placement || getGrandStaffPlacement((bContent.pitch as string) || (bContent.raw as string));
    return pa === pb;
  }
  if (a.module === 'theory') {
    const aNotes = aContent.notes as string[] | undefined;
    const bNotes = bContent.notes as string[] | undefined;
    const aNoteA = aContent.noteA as string || aNotes?.[0];
    const aNoteB = aContent.noteB as string || aNotes?.[1];
    const bNoteA = bContent.noteA as string || bNotes?.[0];
    const bNoteB = bContent.noteB as string || bNotes?.[1];
    const aPlacement = aContent.placement as string | undefined;
    const bPlacement = bContent.placement as string | undefined;
    return aNoteA === bNoteA && aNoteB === bNoteB && aPlacement === bPlacement;
  }
  if (a.module === 'patterns') {
    const aChordType = aContent.chordType as string | undefined;
    const bChordType = bContent.chordType as string | undefined;
    // 和弦题：按 chordName 去重（相同和弦名视为重复）
    if (aChordType === 'chord' && bChordType === 'chord') {
      return (aContent.chordName as string) === (bContent.chordName as string);
    }
    // 传统音型题保持原有去重逻辑
    return true;
  }
  return true;
}


export interface AutoStage {
  id: string;
  module: string;
  stageNum: number;
  title: string;
  description?: string;
  guidance?: string;
  guidanceImages?: GuidanceImage[];
  slices: Slice[];
  questionCount: number;
  noteDisplayMs?: number;          // 音符显示时间（毫秒），闯关模式设置后携带
  noteHiddenMs?: number;           // 音符隐藏时间（毫秒），闯关模式设置后携带
  passCriteria?: {                 // 通关标准，闯关模式使用
    enabled: boolean;
    minAccuracy: number;
  };
  stageVersion?: number;           // 内容版本号；与完成记录比对判断"已更新"
}

// ============================================================
// 手动关卡：教师自定义编排
// ============================================================
export type QuizModuleId = Slice['module']; // 'notes' | 'theory' | 'symbols' | 'patterns'

export interface GuidanceImage {
  id: string;
  url: string;
  alt?: string;
  fileSize?: number;
}

export interface AdventureStage {
  id: string;
  title: string;
  description?: string;            // 关卡卡片说明（冒险地图卡片上显示的文字）
  guidance?: string;               // 学习指导 Markdown，用 {image:id} 占位符引用图片
  guidanceImages?: GuidanceImage[]; // 学习指导中的图片列表
  levelNum: number;
  sourceStageId: string;           // 引用 customStages.id，不再为可选（删除时已有引用检查）
  sourceModule: QuizModuleId;      // 来源模块，用于 CMS 标签展示
  questionCount: number;
  noteDisplayMs?: number;          // 音符显示时间（毫秒），默认 3000
  noteHiddenMs?: number;           // 音符隐藏时间（毫秒），默认 6000
  passCriteria?: {                 // 通关标准
    enabled: boolean;              //   是否启用
    minAccuracy: number;           //   最低正确率百分比（1-100）
  };
  unlockRule: 'previous_clear';
  source?: 'manual' | 'assistant';
  stageVersion?: number;            // 内容版本号；学生端与完成记录比对，判断"已更新"
  createdAt?: number;
  updatedAt?: number;
}

export interface CustomStage {
  id: string;
  module: 'notes' | 'symbols' | 'theory' | 'patterns';
  title: string;
  sliceIds: string[]; // 引用 slicesPool 中的 id
  isPreset?: boolean;
  questionCount?: number;
  guidance?: string;  // 老师为该关卡撰写的「学习指导」Markdown 文本
}

export interface PracticeRecord {
  id: number;
  userId: string;
  stageId: string | null;
  quizId: string;
  module: string;
  isCorrect: boolean;
  answeredWrong: string | null;
  timeSpentMs: number | null;
  createdAt: string;
}

export interface UserQuizStats {
  userId: string;
  quizId: string;
  totalCount: number;
  correctCount: number;
  wrongCount: number;
  lastPracticedAt: string | null;
}

interface AppState {
  slicesPool: Slice[];
  customStages: CustomStage[];
  adventureStages: AdventureStage[];
  adventureCompletedStageIds: string[];
  stageOrder: Record<string, string[]>; // moduleId -> ordered stage ids
  studentProgress: Record<string, number>;

  /** 做题记录的内存缓存；持久化在 IndexedDB（见 src/core/db/localDb.ts）。 */
  practiceRecords: PracticeRecord[];

  /** 本地保存的主线关卡完成统计（stageId -> 统计）。 */
  adventureCompletionStats: Record<string, {
    attemptCount: number;
    bestScore: number;
    passed: boolean;
    stageVersion?: number;
  }>;

  /** 是否关闭「通过上一关才解锁下一关」的顺序限制（全局设置，默认关闭限制）。 */
  unlockAllStages: boolean;

  /** 兼容旧代码的字段，本地版中恒为 null。 */
  lastSyncError: string | null;

  getAllStages: (moduleId: string) => AutoStage[];
  getAdventureStages: () => AutoStage[];

  addSlices: (slices: Slice[]) => { added: Slice[]; skipped: Slice[] };
  updateSlice: (id: string, patch: Partial<Slice>) => void;
  updateSliceDifficulty: (id: string, diffDelta: number) => void;
  removeSlice: (id: string) => void;
  clearPool: () => void;

  setAdventureStages: (stages: AdventureStage[]) => void;
  addAdventureStage: (stage: Omit<AdventureStage, 'levelNum'> & { levelNum?: number }) => void;
  updateAdventureStage: (id: string, patch: Partial<Omit<AdventureStage, 'id'>>) => void;
  removeAdventureStage: (id: string) => void;
  moveAdventureStage: (id: string, direction: 'up' | 'down') => void;
  reorderAdventureStage: (id: string, targetIndex: number) => void;
  completeAdventureStage: (stageId: string, stats?: { correctCount: number; wrongCount: number; timeSpentSec: number; passed?: boolean; stageVersion?: number }) => void;

  addCustomStage: (stage: CustomStage) => void;
  updateCustomStage: (id: string, patch: Partial<CustomStage>) => void;
  removeCustomStage: (id: string) => void;

  setStageOrder: (moduleId: string, orderedIds: string[]) => void;

  unlockNextStage: (moduleId: string, completedStageIndex: number) => void;

  /** 开关：是否取消「必须通过上一关才解锁下一关」的顺序限制。 */
  setUnlockAllStages: (value: boolean) => void;

  /** 从本地数据库（IndexedDB）恢复做题记录，应用启动时调用一次。 */
  hydratePracticeRecords: () => Promise<void>;

  /** 记录一次答题，写入本地 practiceRecords。 */
  recordPractice: (params: {
    stageId?: string;
    quizId: string;
    module: 'notes' | 'symbols' | 'theory' | 'chords' | 'patterns';
    isCorrect: boolean;
    answeredWrong?: string;
    timeSpentMs?: number;
  }) => void;

  /** 拉取当前学生错题列表（isCorrect=false）或全部历史。 */
  fetchPracticeRecords: (params?: { isCorrect?: boolean }) => Promise<PracticeRecord[]>;

  /** 拉取当前学生各题目的统计汇总。 */
  fetchUserQuizStats: () => Promise<UserQuizStats[]>;

  // ── 教师端（本地版为同一个本地学员）查询 action ──
  /** 列出全体学生；本地版只有当前本地学员一条。 */
  fetchAllProfiles: () => Promise<{ id: string; nickname: string; role: string }[]>;
  /** 拉取全体学生的题目统计；本地版即当前学员。 */
  fetchAllUserQuizStats: () => Promise<UserQuizStats[]>;
  /** 拉取全体学生的模块解锁进度；本地版即当前学员。 */
  fetchAllStudentProgress: () => Promise<{ userId: string; module: string; unlocked: number }[]>;
  /** 拉取指定学生的答题记录。支持分页和错题筛选。 */
  fetchStudentPracticeRecords: (
    userId: string,
    params?: { isCorrect?: boolean; limit?: number; offset?: number },
  ) => Promise<PracticeRecord[]>;

  /** 读取本地全量数据并替换本地 slicesPool / customStages / stageOrder。 */
  loadFromRemote: () => Promise<void>;

  /** 本地版进度已持久化，保留此 action 以兼容调用方。 */
  loadAdventureProgressFromRemote: () => Promise<void>;
}

function orderAdventureStages(stages: AdventureStage[]): AdventureStage[] {
  return [...stages]
    .sort((a, b) => a.levelNum - b.levelNum || (a.createdAt || 0) - (b.createdAt || 0))
    .map((stage, index) => ({ ...stage, levelNum: index + 1 }));
}

/** 由本地做题记录聚合出按 quizId 分组的统计。 */
function aggregateQuizStats(records: PracticeRecord[]): UserQuizStats[] {
  const grouped = new Map<string, UserQuizStats>();
  // records 最新在前，这里按时间正序遍历以便 lastPracticedAt 取到最新值。
  for (const record of [...records].reverse()) {
    const existing = grouped.get(record.quizId);
    if (existing) {
      existing.totalCount += 1;
      if (record.isCorrect) existing.correctCount += 1;
      else existing.wrongCount += 1;
      existing.lastPracticedAt = record.createdAt;
    } else {
      grouped.set(record.quizId, {
        userId: record.userId,
        quizId: record.quizId,
        totalCount: 1,
        correctCount: record.isCorrect ? 1 : 0,
        wrongCount: record.isCorrect ? 0 : 1,
        lastPracticedAt: record.createdAt,
      });
    }
  }
  return [...grouped.values()];
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      slicesPool: [],
      customStages: [],
      adventureStages: [],
      adventureCompletedStageIds: [],
      stageOrder: {},
      studentProgress: {
        notes: 1,
        symbols: 1,
        theory: 1,
        patterns: 1,
      },
      practiceRecords: [],
      adventureCompletionStats: {},
      unlockAllStages: false,
      lastSyncError: null,

      getAllStages: (moduleId) => {
        const state = get();
        const stages: AutoStage[] = state.customStages
          .filter(cs => cs.module === moduleId)
          .map((cs, idx) => {
            const slices = cs.sliceIds
              .map(sid => state.slicesPool.find(s => s.id === sid))
              .filter(Boolean) as Slice[];
            return { id: cs.id, module: cs.module, stageNum: idx + 1, title: cs.title, slices, questionCount: cs.questionCount || slices.length };
          })
          .filter(s => s.slices.length > 0);

        const order = state.stageOrder[moduleId];
        if (order && order.length > 0) {
          const stageMap = new Map(stages.map(s => [s.id, s]));
          return order.flatMap((id, idx) => {
            const s = stageMap.get(id);
            return s ? [{ ...s, stageNum: idx + 1 }] : [];
          });
        }
        return stages;
      },

      getAdventureStages: () => {
        const state = get();
        if (state.adventureStages.length === 0) return [];
        return orderAdventureStages(state.adventureStages).map((stage, idx) => {
          const sourceStage = state.customStages.find(cs => cs.id === stage.sourceStageId);
          if (!sourceStage) {
            return {
              id: stage.id,
              module: 'adventure',
              stageNum: idx + 1,
              title: stage.title,
              description: stage.description,
              guidance: stage.guidance,
              guidanceImages: stage.guidanceImages,
              slices: [],
              questionCount: 0,
              noteDisplayMs: stage.noteDisplayMs ?? 3000,
              noteHiddenMs: stage.noteHiddenMs ?? 6000,
              passCriteria: stage.passCriteria,
              stageVersion: stage.stageVersion,
            };
          }
          const slices = sourceStage.sliceIds
            .map(sid => state.slicesPool.find(s => s.id === sid))
            .filter(Boolean) as Slice[];
          const qc = stage.questionCount || sourceStage.questionCount || sourceStage.sliceIds.length || slices.length;
          return {
            id: stage.id,
            module: 'adventure',
            stageNum: idx + 1,
            title: stage.title || sourceStage.title,
            description: stage.description || '',
            guidance: stage.guidance ?? sourceStage.guidance ?? '',
            guidanceImages: stage.guidanceImages ?? [],
            slices,
            questionCount: qc,
            noteDisplayMs: stage.noteDisplayMs ?? 3000,
            noteHiddenMs: stage.noteHiddenMs ?? 6000,
            passCriteria: stage.passCriteria,
            stageVersion: stage.stageVersion,
          };
        });
      },

      addSlices: (slices) => {
        const now = Date.now();
        const accepted: Slice[] = [];
        const skipped: Slice[] = [];
        set((state) => {
          const newPool = [...state.slicesPool];
          slices.forEach(slice => {
            if (!newPool.some(existing => areSlicesDuplicate(existing, slice))) {
              const stamped = { ...slice, createdAt: slice.createdAt || now };
              newPool.push(stamped);
              accepted.push(stamped);
            } else {
              skipped.push(slice);
            }
          });
          return { slicesPool: newPool };
        });
        return { added: accepted, skipped };
      },

      updateSlice: (id, patch) => {
        set((state) => ({
          slicesPool: state.slicesPool.map(s => (s.id === id ? { ...s, ...patch } : s)),
        }));
      },

      updateSliceDifficulty: (id, diffDelta) => {
        set((state) => ({
          slicesPool: state.slicesPool.map(slice => {
            if (slice.id !== id) return slice;
            const difficulty = Math.max(1, Math.min(10, slice.difficulty + diffDelta));
            return { ...slice, difficulty };
          }),
        }));
      },

      removeSlice: (id) => {
        set((state) => ({
          slicesPool: state.slicesPool.filter(s => s.id !== id),
          customStages: state.customStages.map(cs => ({
            ...cs,
            sliceIds: cs.sliceIds.filter(sid => sid !== id),
          })),
        }));
      },

      clearPool: () => {
        set({ slicesPool: [] });
      },

      addCustomStage: (stage) => {
        set((state) => ({
          customStages: [...state.customStages, stage],
          stageOrder: {
            ...state.stageOrder,
            [stage.module]: [...(state.stageOrder[stage.module] || []), stage.id],
          },
        }));
      },

      updateCustomStage: (id, patch) => {
        set((state) => ({
          customStages: state.customStages.map(cs =>
            cs.id === id ? { ...cs, ...patch } : cs
          ),
        }));
      },

      removeCustomStage: (id) => {
        const state = get();
        const referencingAdventure = state.adventureStages.find(stage => stage.sourceStageId === id);
        if (referencingAdventure) {
          throw new Error(
            `无法删除：此关卡正在被冒险路线中的关卡「${referencingAdventure.title}」引用。请先在「主线编排」中移除该冒险关卡。`
          );
        }
        set((state) => ({
          customStages: state.customStages.filter(cs => cs.id !== id),
          stageOrder: Object.fromEntries(
            Object.entries(state.stageOrder).map(([mod, ids]) => [mod, ids.filter(i => i !== id)])
          ),
        }));
      },

      setAdventureStages: (stages) => {
        set({ adventureStages: orderAdventureStages(stages) });
      },

      addAdventureStage: (stage) => {
        const now = Date.now();
        set((state) => ({
          adventureStages: orderAdventureStages([
            ...state.adventureStages,
            {
              id: stage.id,
              title: stage.title,
              description: stage.description,
              guidance: stage.guidance,
              guidanceImages: stage.guidanceImages,
              levelNum: stage.levelNum ?? state.adventureStages.length + 1,
              sourceStageId: stage.sourceStageId,
              sourceModule: stage.sourceModule,
              questionCount: stage.questionCount,
              unlockRule: 'previous_clear',
              source: stage.source || 'manual',
              createdAt: stage.createdAt || now,
              updatedAt: now,
            },
          ]),
        }));
      },

      updateAdventureStage: (id, patch) => {
        set((state) => ({
          adventureStages: orderAdventureStages(state.adventureStages.map(stage =>
            stage.id === id ? { ...stage, ...patch, updatedAt: Date.now() } : stage
          )),
        }));
      },

      removeAdventureStage: (id) => {
        set((state) => ({
          adventureStages: orderAdventureStages(state.adventureStages.filter(stage => stage.id !== id)),
        }));
      },

      moveAdventureStage: (id, direction) => {
        set((state) => {
          const ordered = orderAdventureStages(state.adventureStages);
          const index = ordered.findIndex(stage => stage.id === id);
          const targetIndex = direction === 'up' ? index - 1 : index + 1;
          if (index < 0 || targetIndex < 0 || targetIndex >= ordered.length) return state;
          const next = [...ordered];
          const [moved] = next.splice(index, 1);
          next.splice(targetIndex, 0, moved);
          return {
            adventureStages: next.map((stage, i) => ({ ...stage, levelNum: i + 1 })),
          };
        });
      },

      reorderAdventureStage: (id, targetIndex) => {
        set((state) => {
          const ordered = orderAdventureStages(state.adventureStages);
          const fromIndex = ordered.findIndex(stage => stage.id === id);
          if (fromIndex < 0 || targetIndex < 0 || targetIndex >= ordered.length) return state;
          const next = [...ordered];
          const [moved] = next.splice(fromIndex, 1);
          next.splice(targetIndex, 0, moved);
          return {
            adventureStages: next.map((stage, i) => ({ ...stage, levelNum: i + 1 })),
          };
        });
      },

      completeAdventureStage: (stageId, stats) => {
        const passed = stats?.passed ?? true;
        set((state) => {
          const correct = stats?.correctCount ?? 0;
          const wrong = stats?.wrongCount ?? 0;
          const total = correct + wrong;
          const score = total > 0 ? Math.round((correct / total) * 100) : 0;
          const prev = state.adventureCompletionStats[stageId];
          const nextStats = {
            attemptCount: (prev?.attemptCount ?? 0) + 1,
            bestScore: Math.max(prev?.bestScore ?? 0, score),
            passed: (prev?.passed ?? false) || passed,
            stageVersion: stats?.stageVersion ?? prev?.stageVersion,
          };

          const nextCompleted = passed && !state.adventureCompletedStageIds.includes(stageId)
            ? [...state.adventureCompletedStageIds, stageId]
            : state.adventureCompletedStageIds;

          return {
            adventureCompletedStageIds: nextCompleted,
            adventureCompletionStats: { ...state.adventureCompletionStats, [stageId]: nextStats },
          };
        });
      },

      setStageOrder: (moduleId, orderedIds) => {
        set((state) => ({
          stageOrder: { ...state.stageOrder, [moduleId]: orderedIds },
        }));
      },

      unlockNextStage: (moduleId, completedStageIndex) => {
        set((state) => {
          const current = state.studentProgress[moduleId] || 1;
          if (completedStageIndex !== current) return state;
          return {
            studentProgress: { ...state.studentProgress, [moduleId]: current + 1 },
          };
        });
      },

      setUnlockAllStages: (value) => {
        set({ unlockAllStages: value });
      },

      hydratePracticeRecords: async () => {
        // IndexedDB 是做题记录的权威存储，启动时读回内存供界面同步渲染。
        const stored = await getAllPracticeRecords();
        const memory = get().practiceRecords;
        if (stored.length > 0) {
          set({ practiceRecords: stored });
          return;
        }
        // 旧版本把记录存在 localStorage 里，这里做一次性迁移。
        if (memory.length > 0) {
          await replacePracticeRecords(memory);
        }
      },

      recordPractice: (params) => {
        const state = get();
        const record: PracticeRecord = {
          id: state.practiceRecords.length > 0 ? state.practiceRecords[0].id + 1 : 1,
          userId: LOCAL_USER_ID,
          stageId: params.stageId ?? null,
          quizId: params.quizId,
          module: params.module,
          isCorrect: params.isCorrect,
          answeredWrong: params.answeredWrong ?? null,
          timeSpentMs: params.timeSpentMs ?? null,
          createdAt: new Date().toISOString(),
        };
        // 先更新内存让界面立刻响应，再异步落库（IndexedDB）。
        set({ practiceRecords: [record, ...state.practiceRecords].slice(0, PRACTICE_RECORDS_LIMIT) });
        void addPracticeRecord(record).then(() => trimPracticeRecords(PRACTICE_RECORDS_LIMIT));
      },

      fetchPracticeRecords: async (params) => {
        const stored = await getAllPracticeRecords();
        const records = stored.length > 0 ? stored : get().practiceRecords;
        const filtered = params?.isCorrect === undefined
          ? records
          : records.filter(record => record.isCorrect === params.isCorrect);
        return filtered.slice(0, 500);
      },

      fetchUserQuizStats: async () => {
        const stored = await getAllPracticeRecords();
        return aggregateQuizStats(stored.length > 0 ? stored : get().practiceRecords);
      },

      // ── 教师端查询 action 实现（本地版只有当前学员） ──
      fetchAllProfiles: async () => [
        { id: LOCAL_USER_ID, nickname: LOCAL_NICKNAME, role: 'admin' },
      ],

      fetchAllUserQuizStats: async () => {
        const stored = await getAllPracticeRecords();
        return aggregateQuizStats(stored.length > 0 ? stored : get().practiceRecords);
      },

      fetchAllStudentProgress: async () => {
        const progress = get().studentProgress;
        return Object.entries(progress).map(([module, unlocked]) => ({
          userId: LOCAL_USER_ID,
          module,
          unlocked,
        }));
      },

      fetchStudentPracticeRecords: async (userId, params) => {
        const limit = params?.limit ?? 50;
        const offset = params?.offset ?? 0;
        const stored = await getAllPracticeRecords();
        const records = stored.length > 0 ? stored : get().practiceRecords;
        const filtered = records.filter(record => {
          if (record.userId !== userId) return false;
          if (params?.isCorrect !== undefined && record.isCorrect !== params.isCorrect) return false;
          return true;
        });
        return filtered.slice(offset, offset + limit);
      },

      loadFromRemote: async () => {
        const provider = getStorageProvider();
        if (!provider) return;
        try {
          const data = await provider.load();
          if (!data) return;
          set({
            slicesPool: data.slicesPool,
            customStages: data.customStages,
            adventureStages: data.adventureStages || [],
            lastSyncError: null,
          });
        } catch (e) {
          const message = e instanceof Error ? e.message : String(e);
          set({ lastSyncError: `load: ${message}` });
        }
      },

      loadAdventureProgressFromRemote: async () => {
        // 本地版进度已随 store 一起持久化，无需合并远端数据。
      },
    }),
    {
      name: 'sight-reading-v2-store',
      // 整个状态写进本地数据库（IndexedDB），容量远大于 localStorage。
      storage: createJSONStorage(() => indexedDbStateStorage),
      partialize: (state) => ({
        slicesPool: state.slicesPool,
        customStages: state.customStages,
        adventureStages: state.adventureStages,
        adventureCompletedStageIds: state.adventureCompletedStageIds,
        stageOrder: state.stageOrder,
        studentProgress: state.studentProgress,
        adventureCompletionStats: state.adventureCompletionStats,
        unlockAllStages: state.unlockAllStages,
        // practiceRecords 单独存在 IndexedDB 的 practice_records 仓库里（带索引、可裁剪），
        // 这里只留一个内存缓存，避免每次状态写入都搬运几千条记录。
      }),
    }
  )
);
