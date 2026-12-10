const MAX_BYTES = 1.5 * 1024 * 1024; // 1.5 MB（data URL 会随关卡数据一起进 localStorage，需控制体积）

export class GuidanceImageUploadError extends Error {}

export interface UploadResult {
  url: string;
  imageId: string;
}

function randomId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function shortId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `img_${rand}`;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new GuidanceImageUploadError('图片读取失败，请重试'));
    reader.readAsDataURL(file);
  });
}

/**
 * 本地版：把图片读成 data URL 直接内嵌。
 *
 * 图片地址会随关卡数据一起保存在浏览器 localStorage 中，
 * 因此不需要任何对象存储服务，也不会产生外链。
 */
export async function uploadGuidanceImage(file: File): Promise<UploadResult> {
  if (!file.type.startsWith('image/')) {
    throw new GuidanceImageUploadError(`不支持的文件类型：${file.type || '未知'}`);
  }
  if (file.size > MAX_BYTES) {
    throw new GuidanceImageUploadError(
      `图片过大（${(file.size / 1024 / 1024).toFixed(1)} MB），本地版最大 1.5 MB`,
    );
  }

  try {
    const url = await readAsDataUrl(file);
    return { url, imageId: shortId() };
  } catch (error) {
    if (error instanceof GuidanceImageUploadError) throw error;
    throw new GuidanceImageUploadError(
      `图片处理失败：${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

/** 本地版的图片数据内嵌在关卡数据里，从 guidanceImages 数组移除即完成删除。 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function deleteGuidanceImage(_imageId?: string, _stageId?: string): Promise<void> {
  // no-op
}

/** 供 UI 生成唯一 ID（本地版用于新插图）。 */
export function createImageId(): string {
  return shortId();
}

export { randomId as createStoragePathId };
