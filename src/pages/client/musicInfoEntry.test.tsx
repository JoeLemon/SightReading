import { describe, expect, it, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import MainMenu from './MainMenu';
import FreePracticeHub from './FreePracticeHub';

afterEach(() => {
  cleanup();
});

function renderWithRouter(element: React.ReactElement) {
  return render(<MemoryRouter>{element}</MemoryRouter>);
}

describe('首页知识说明入口', () => {
  it('列出零基础说明按钮，并且能打开词条', () => {
    renderWithRouter(<MainMenu />);

    const guide = screen.getByRole('button', { name: /音乐知识：什么是视奏/ });
    expect(guide).toBeTruthy();
    expect(screen.getByRole('button', { name: /音乐知识：五线谱怎么看/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /音乐知识：两种答题方式/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /音乐知识：零基础怎么安排练习/ })).toBeTruthy();

    fireEvent.click(guide);
    expect(screen.getByRole('dialog').textContent).toContain('视奏就是');
  });
});

describe('自由练习页知识说明入口', () => {
  it('每个模块卡片都有对应的 i 图标', () => {
    renderWithRouter(<FreePracticeHub />);

    expect(screen.getByRole('button', { name: /音乐知识：五线谱怎么看/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /音乐知识：什么是音程/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /音乐知识：什么是和弦/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /音乐知识：音乐表情记号/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /音乐知识：和声进行与罗马数字/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /音乐知识：旋律回放怎么练/ })).toBeTruthy();
  });
});
