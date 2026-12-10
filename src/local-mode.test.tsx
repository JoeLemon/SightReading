import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from './core/auth/AuthProvider';
import { LOCAL_STAGE_DATA_KEY } from './core/storage';
import AdventureMap from './pages/client/AdventureMap';
import ProfilePage from './pages/client/ProfilePage';
import CMSLayout from './pages/cms/CMSLayout';
import AccountMenu from './components/auth/AccountMenu';

beforeEach(() => {
  // 模拟"已经打开过一次"的状态：本地已有数据，不再走种子文件 fetch。
  localStorage.setItem(
    LOCAL_STAGE_DATA_KEY,
    JSON.stringify({ slicesPool: [], customStages: [], updatedAt: new Date().toISOString() }),
  );
});

afterEach(() => {
  cleanup();
});

describe('本地模式：课程限制已全部移除', () => {
  it('闯关地图不再出现"未注册仅可体验前 3 关"的限制', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/client/adventure']}>
          <AdventureMap />
        </MemoryRouter>
      </AuthProvider>,
    );
    expect(screen.queryByText(/未注册用户仅可体验/)).toBeNull();
    expect(screen.queryByText('需注册')).toBeNull();
  });

  it('个人页无需登录即可访问，且没有"退出登录"', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/client/profile/ranking']}>
          <ProfilePage />
        </MemoryRouter>
      </AuthProvider>,
    );
    expect(screen.getAllByText('本地学员').length).toBeGreaterThan(0);
    expect(screen.queryByText('退出登录')).toBeNull();
  });

  it('教师端不再有登录门禁', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/cms']}>
          <CMSLayout />
        </MemoryRouter>
      </AuthProvider>,
    );
    expect(screen.getByText('智能教研引擎')).toBeTruthy();
    expect(screen.queryByText(/请先登录/)).toBeNull();
    expect(screen.queryByText(/没有访问权限/)).toBeNull();
  });

  it('账号入口显示本地身份而不是"登录 / 注册"', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/client']}>
          <AccountMenu />
        </MemoryRouter>
      </AuthProvider>,
    );
    expect(screen.getAllByText('本地学员').length).toBe(1);
    expect(screen.queryByText(/登录 \/ 注册/)).toBeNull();
  });
});
