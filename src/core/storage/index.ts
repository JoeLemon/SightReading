/**
 * Storage module entry point（本地版）。
 *
 * 所有题库 / 关卡数据都保存在浏览器本地数据库（IndexedDB）中：
 * - 首次打开时从 /stages-local-test.json 载入内置种子数据
 * - 之后所有编辑（教师端）与本机保存都在本地数据库内完成
 *
 * 不再连接 Supabase 或 Cloudflare。
 */

export type { StageData, StorageProvider } from './types';

import { LocalStorageProvider } from './LocalStorageProvider';
import type { StorageProvider } from './types';

export { LocalStorageProvider, LOCAL_STAGE_DATA_KEY } from './LocalStorageProvider';

/** 本地版恒返回本地数据库提供者。 */
export function getStorageProvider(): StorageProvider | null {
  return new LocalStorageProvider();
}
