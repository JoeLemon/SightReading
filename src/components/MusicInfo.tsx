import { useEffect, useId, useState } from 'react';
import { Info, X } from 'lucide-react';
import { getGlossaryTopic, type GlossaryTopic } from '../core/theory/musicGlossary';

interface Props {
  /** 词条 id，见 `src/core/theory/musicGlossary.ts`。 */
  topic: string;
  /** 按钮尺寸，默认 20。 */
  size?: number;
  /** 按钮颜色，默认 slate。 */
  color?: string;
  /** 追加在按钮上的类名，便于个别页面微调位置。 */
  className?: string;
  /**
   * 可选文字标签。传入后按钮从圆形「i」变成带文字的胶囊按钮，
   * 用于首页这类需要引导新手点击的位置。
   */
  label?: string;
}

/**
 * 音乐知识说明入口：一个「i」图标按钮，点开弹出词条卡片。
 *
 * 面向零基础用户：每个词条都用大白话解释「这是什么、为什么练、怎么练」，
 * 不假设读者有乐理背景。词条不存在时不渲染任何东西，避免出现空图标。
 */
export default function MusicInfo({ topic, size = 18, color = '#94a3b8', className, label }: Props) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const entry: GlossaryTopic | undefined = getGlossaryTopic(topic);

  // Esc 关闭，和浏览器原生的弹层习惯保持一致。
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!entry) return null;

  return (
    <>
      <button
        type="button"
        className={`music-info-trigger${label ? ' music-info-trigger--labelled' : ''}${className ? ` ${className}` : ''}`}
        aria-label={`音乐知识：${entry.title}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={entry.title}
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
        style={label ? { color } : { width: size + 8, height: size + 8, color }}
      >
        <Info size={size} strokeWidth={2.4} />
        {label && <span>{label}</span>}
      </button>

      {open && (
        <div
          className="music-info-backdrop"
          role="presentation"
          onClick={() => setOpen(false)}
        >
          <div
            className="music-info-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="music-info-close"
              aria-label="关闭"
              onClick={() => setOpen(false)}
            >
              <X size={18} />
            </button>

            <div className="music-info-head">
              <span className="music-info-badge">
                <Info size={14} /> 音乐知识
              </span>
              <h2 id={titleId} className="music-info-title">
                {entry.title}
              </h2>
              {entry.subtitle && <p className="music-info-subtitle">{entry.subtitle}</p>}
            </div>

            <p className="music-info-summary">{entry.summary}</p>

            <ul className="music-info-list">
              {entry.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>

            {entry.example && (
              <p className="music-info-example">
                <strong>例子</strong>
                {entry.example}
              </p>
            )}

            {entry.tip && (
              <p className="music-info-tip">
                <strong>小建议</strong>
                {entry.tip}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
