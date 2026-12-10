import { describe, expect, it, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import MusicInfo from './MusicInfo';
import { GLOSSARY_TOPICS, MODULE_TOPIC, getGlossaryTopic } from '../core/theory/musicGlossary';

afterEach(() => {
  cleanup();
});

describe('音乐知识词条', () => {
  it('每个词条都有标题、解释和至少一条要点', () => {
    expect(GLOSSARY_TOPICS.length).toBeGreaterThan(0);
    for (const topic of GLOSSARY_TOPICS) {
      expect(topic.id.trim().length).toBeGreaterThan(0);
      expect(topic.title.trim().length).toBeGreaterThan(0);
      expect(topic.summary.trim().length).toBeGreaterThan(0);
      expect(topic.bullets.length).toBeGreaterThan(0);
    }
  });

  it('词条 id 唯一', () => {
    const ids = GLOSSARY_TOPICS.map((topic) => topic.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('模块映射指向真实存在的词条', () => {
    for (const topicId of Object.values(MODULE_TOPIC)) {
      expect(getGlossaryTopic(topicId)).toBeDefined();
    }
  });

  it('未知 id 返回 undefined', () => {
    expect(getGlossaryTopic('no-such-topic')).toBeUndefined();
  });
});

describe('MusicInfo 组件', () => {
  it('渲染 i 图标按钮，点击后弹出词条内容', () => {
    render(<MusicInfo topic="interval" />);
    const trigger = screen.getByRole('button', { name: /音乐知识：什么是音程/ });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('什么是音程');
    expect(dialog.textContent).toContain('两个音之间的距离');
  });

  it('关闭按钮可以收起弹层', () => {
    render(<MusicInfo topic="chord" />);
    fireEvent.click(screen.getByRole('button', { name: /音乐知识：什么是和弦/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('支持文字标签形式', () => {
    render(<MusicInfo topic="practice-plan" label="练习路线" />);
    expect(screen.getByRole('button', { name: /音乐知识：零基础怎么安排练习/ }).textContent).toContain('练习路线');
  });

  it('未知词条不渲染任何内容', () => {
    const { container } = render(<MusicInfo topic="does-not-exist" />);
    expect(container.firstChild).toBeNull();
  });
});
