import type { StorageProvider, StageData } from './types';
import type { Slice, SliceContent } from '../store/useAppStore';
import { kvGet, kvSet } from '../db/localDb';

type SliceModule = 'notes' | 'symbols' | 'theory' | 'patterns';

/**
 * 纯本地存储提供者：所有题库/关卡数据保存在浏览器本地数据库（IndexedDB）中。
 *
 * - save(): 写入 IndexedDB 的 kv 仓库（key = sight-reading-stage-data）
 * - load(): 优先读本地数据库；其次兼容旧版 localStorage 数据；
 *           首次使用时回退到内置种子文件 /stages-local-test.json（打包在 public/ 里）。
 */
export const LOCAL_STAGE_DATA_KEY = 'sight-reading-stage-data';
const SEED_URL = '/stages-local-test.json';

/** 旧版种子数据用 `type: 'A' | 'B'` 表示模块，这里统一归一化为 `module`。 */
function normalizeSlice(raw: unknown): Slice | null {
  if (!raw || typeof raw !== 'object') return null;
  const source = raw as Record<string, unknown>;
  if (!source.id) return null;

  const moduleFromType = (type: unknown): SliceModule | null => {
    switch (type) {
      case 'A':
        return 'notes';
      case 'B':
        return 'symbols';
      case 'C':
        return 'theory';
      case 'D':
        return 'patterns';
      default:
        return null;
    }
  };

  const moduleFromPrefix = (id: string): SliceModule | null => {
    if (id.startsWith('A_')) return 'notes';
    if (id.startsWith('B_')) return 'symbols';
    if (id.startsWith('C_')) return 'theory';
    if (id.startsWith('D_')) return 'patterns';
    return null;
  };

  const content = (source.content ?? {}) as SliceContent;
  const contentProbe = (source.content ?? {}) as unknown as Record<string, unknown>;
  const moduleFromContent = (): SliceModule | null => {
    if (typeof contentProbe.pitch === 'string') return 'notes';
    if (typeof contentProbe.symbol === 'string') return 'symbols';
    if ('theory' in contentProbe || typeof contentProbe.noteA === 'string') return 'theory';
    if ('pattern' in contentProbe || typeof contentProbe.chordName === 'string') return 'patterns';
    return null;
  };

  const module =
    (typeof source.module === 'string' ? (source.module as SliceModule) : null) ??
    moduleFromType(source.type) ??
    moduleFromPrefix(String(source.id)) ??
    moduleFromContent();

  if (!module) return null;

  const slice: Slice = {
    id: String(source.id),
    module,
    content,
    difficulty: typeof source.difficulty === 'number' ? source.difficulty : 1,
  };
  if (typeof source.createdAt === 'number') slice.createdAt = source.createdAt;
  return slice;
}

export function normalizeStageData(raw: unknown): StageData | null {
  if (!raw || typeof raw !== 'object') return null;
  const source = raw as Record<string, unknown>;
  if (!Array.isArray(source.slicesPool)) return null;

  return {
    slicesPool: source.slicesPool
      .map(normalizeSlice)
      .filter((slice: Slice | null): slice is Slice => slice !== null),
    customStages: Array.isArray(source.customStages)
      ? (source.customStages as StageData['customStages'])
      : [],
    adventureStages: Array.isArray(source.adventureStages)
      ? (source.adventureStages as NonNullable<StageData['adventureStages']>)
      : [],
    updatedAt: typeof source.updatedAt === 'string' ? source.updatedAt : new Date().toISOString(),
  };
}

export class LocalStorageProvider implements StorageProvider {
  readonly name = 'Local Storage';

  async save(data: StageData): Promise<void> {
    const payload: StageData = { ...data, updatedAt: new Date().toISOString() };
    try {
      await kvSet(LOCAL_STAGE_DATA_KEY, payload);
    } catch (error) {
      throw new Error(
        `保存到本地数据库失败：${error instanceof Error ? error.message : String(error)}。` +
          '可能是浏览器存储空间不足，请清理浏览器数据后重试。',
        { cause: error },
      );
    }
  }

  async load(): Promise<StageData | null> {
    const fromDb = await kvGet<StageData>(LOCAL_STAGE_DATA_KEY);
    if (fromDb) {
      const parsed = normalizeStageData(fromDb);
      if (parsed) return parsed;
    }

    // 兼容上一版把题库存在 localStorage 里的数据，读到后顺手迁进本地数据库。
    const legacy = localStorage.getItem(LOCAL_STAGE_DATA_KEY);
    if (legacy) {
      try {
        const parsed = normalizeStageData(JSON.parse(legacy));
        if (parsed) {
          await this.save(parsed);
          return parsed;
        }
      } catch (error) {
        console.error('[LocalStorageProvider] 旧版本地数据解析失败，回退到内置种子数据：', error);
      }
    }

    try {
      // 相对路径在 Node（vitest）下无法直接 fetch，先补全为绝对地址。
      const seedUrl =
        typeof window !== 'undefined' && window.location?.origin
          ? new URL(SEED_URL, window.location.origin).toString()
          : SEED_URL;
      const response = await fetch(seedUrl, { cache: 'no-cache' });
      if (!response.ok) return null;
      const seed = normalizeStageData(await response.json());
      if (!seed) return null;
      // 已归一化后，尽量也回写一次，让后续加载更快。
      try {
        await this.save(seed);
      } catch {
        // 忽略回写失败（例如隐私模式）。
      }
      return seed;
    } catch (error) {
      console.error('[LocalStorageProvider] 读取内置种子数据失败：', error);
      return null;
    }
  }
}
