/**
 * Storage Provider Interface
 *
 * Abstraction layer for data persistence.
 * The local build ships a single implementation (localStorage); the interface is
 * kept so alternative backends can be swapped in without touching call sites.
 */

import type { Slice, CustomStage, AdventureStage } from '../store/useAppStore';

export interface StageData {
  slicesPool: Slice[];
  customStages: CustomStage[];
  adventureStages?: AdventureStage[];
  updatedAt: string; // ISO timestamp
}

export interface StorageProvider {
  /** Unique name for this provider (for display/debugging) */
  name: string;

  /**
   * Save the current stage data to storage.
   * Called by the teacher CMS when they click "保存到本地".
   */
  save(data: StageData): Promise<void>;

  /**
   * Load stage data from storage.
   * Called by the app on startup.
   * Returns null if no data exists yet.
   */
  load(): Promise<StageData | null>;
}
