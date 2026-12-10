import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { LocalFeedbackStorage, resetFeedbackStorage } from './FeedbackStorage';
import { kvSet } from '../db/localDb';

describe('LocalFeedbackStorage — 反馈写进本地数据库', () => {
  beforeEach(async () => {
    resetFeedbackStorage();
    localStorage.clear();
    await kvSet('feedback_local', { entries: [], lastUpdated: new Date().toISOString() });
  });

  it('新增反馈后可以读回，状态为 new', async () => {
    const storage = new LocalFeedbackStorage();
    const { id } = await storage.add({ category: 'bug', nickname: ' 小明 ', content: '  按钮点不动  ' });

    const all = await storage.getAll();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ id, category: 'bug', nickname: '小明', content: '按钮点不动', status: 'new' });
  });

  it('空昵称回退为匿名用户', async () => {
    const storage = new LocalFeedbackStorage();
    await storage.add({ category: 'feature', nickname: '   ', content: '希望增加夜间模式' });

    expect((await storage.getAll())[0].nickname).toBe('匿名用户');
  });

  it('改状态与删除都生效', async () => {
    const storage = new LocalFeedbackStorage();
    const { id } = await storage.add({ category: 'bug', nickname: 'A', content: 'x' });

    await storage.updateStatus(id, 'resolved');
    expect(await storage.getResolved()).toHaveLength(1);

    await storage.delete(id);
    expect(await storage.getAll()).toHaveLength(0);
  });

  it('修改不存在的反馈会抛错', async () => {
    const storage = new LocalFeedbackStorage();
    await expect(storage.updateStatus('missing', 'read')).rejects.toThrow('Feedback not found');
  });
});
