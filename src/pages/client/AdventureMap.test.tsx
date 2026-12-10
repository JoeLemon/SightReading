import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../core/auth/AuthProvider';
import { useAppStore } from '../../core/store/useAppStore';
import type { AdventureStage, CustomStage, Slice } from '../../core/store/useAppStore';
import AdventureMap from './AdventureMap';

const slice: Slice = {
  id: 'note_C4',
  module: 'notes',
  content: { pitch: 'C4', raw: 'C4' },
  difficulty: 1,
};

const customStage: CustomStage = {
  id: 'cs_1',
  module: 'notes',
  title: '单音基础',
  sliceIds: ['note_C4'],
};

function makeAdventureStage(id: string, levelNum: number): AdventureStage {
  return {
    id,
    title: `第 ${levelNum} 关`,
    description: '',
    levelNum,
    sourceStageId: 'cs_1',
    sourceModule: 'notes',
    questionCount: 1,
    unlockRule: 'previous_clear',
  };
}

function renderMap() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/client/adventure']}>
        <AdventureMap />
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('闯关地图 — 顺序解锁开关', () => {
  beforeEach(() => {
    useAppStore.setState({
      slicesPool: [slice],
      customStages: [customStage],
      adventureStages: [makeAdventureStage('adv_1', 1), makeAdventureStage('adv_2', 2), makeAdventureStage('adv_3', 3)],
      adventureCompletedStageIds: [],
      stageOrder: {},
      unlockAllStages: false,
    });
  });

  afterEach(() => {
    cleanup();
    useAppStore.setState({ unlockAllStages: false });
  });

  it('默认开启顺序限制：只有第一关可点，其余为锁定', () => {
    renderMap();

    const buttons = screen.getAllByRole('button').filter(btn => btn.className.includes('adventure-quest-card'));
    expect(buttons).toHaveLength(3);
    expect(buttons[0].hasAttribute('disabled')).toBe(false);
    expect(buttons[1].hasAttribute('disabled')).toBe(true);
    expect(buttons[2].hasAttribute('disabled')).toBe(true);
    expect(screen.getAllByText('锁定').length).toBe(2);
  });

  it('打开开关后所有关卡都可以直接挑战', () => {
    renderMap();
    const toggle = screen.getByRole('checkbox') as HTMLInputElement;
    expect(toggle.checked).toBe(false);

    toggle.click();

    expect(useAppStore.getState().unlockAllStages).toBe(true);
    const buttons = screen.getAllByRole('button').filter(btn => btn.className.includes('adventure-quest-card'));
    expect(buttons.every(btn => !btn.hasAttribute('disabled'))).toBe(true);
    expect(screen.queryByText('锁定')).toBeNull();
    expect(screen.getByText(/顺序限制已关闭/)).toBeTruthy();
  });

  it('开关状态保存在 store 中，重挂载后仍生效', () => {
    renderMap();
    screen.getByRole('checkbox').click();
    cleanup();

    renderMap();
    const toggle = screen.getByRole('checkbox') as HTMLInputElement;
    expect(toggle.checked).toBe(true);
    const buttons = screen.getAllByRole('button').filter(btn => btn.className.includes('adventure-quest-card'));
    expect(buttons.every(btn => !btn.hasAttribute('disabled'))).toBe(true);
  });
});
