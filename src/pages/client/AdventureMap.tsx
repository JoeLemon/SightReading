import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { CSSProperties } from 'react';
import { Check, Loader2, Lock, LockOpen, Music2, Play, RefreshCw, Route, Trophy } from 'lucide-react';
import { useAppStore } from '../../core/store/useAppStore';
import MusicInfo from '../../components/MusicInfo';

const pathColors = ['#2563eb', '#0891b2', '#7c3aed', '#16a34a', '#ea580c', '#d946ef', '#f59e0b', '#06b6d4', '#84cc16', '#6366f1'];

export default function AdventureMap() {
  const navigate = useNavigate();
  const slicesPool = useAppStore(s => s.slicesPool);
  const customStages = useAppStore(s => s.customStages);
  const adventureStages = useAppStore(s => s.adventureStages);
  const stageOrder = useAppStore(s => s.stageOrder);
  const getAdventureStages = useAppStore(s => s.getAdventureStages);
  const completedIds = useAppStore(s => s.adventureCompletedStageIds);
  const completions = useAppStore(s => s.adventureCompletionStats);
  const unlockAllStages = useAppStore(s => s.unlockAllStages);
  const setUnlockAllStages = useAppStore(s => s.setUnlockAllStages);

  const [loading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stages = useMemo(
    () => getAdventureStages(),
    [getAdventureStages, slicesPool, customStages, stageOrder, adventureStages],
  );

  const totalLevels = stages.length;
  const completedCount = stages.filter(s => completedIds.includes(s.id)).length;

  const renderPassCriteria = useCallback((stage: typeof stages[number]) => {
    if (!stage.passCriteria?.enabled) return null;
    return (
      <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '4px', background: '#fef2f2', color: '#dc2626', fontWeight: 600, marginLeft: '6px' }}>
        需 ≥{stage.passCriteria.minAccuracy}%
      </span>
    );
  }, []);

  const renderCompletionStats = useCallback((stageId: string, isCompleted: boolean) => {
    const info = completions[stageId];
    if (!info) return null;
    if (isCompleted) {
      return (
        <small style={{ display: 'block', color: '#059669', fontWeight: 600, marginTop: '2px', fontSize: '0.75rem' }}>
          最高正确率 {info.bestScore}%
        </small>
      );
    }
    return (
      <small style={{ display: 'block', color: '#d97706', fontWeight: 600, marginTop: '2px', fontSize: '0.75rem' }}>
        已试 {info.attemptCount} 次 · 最高 {info.bestScore}%
      </small>
    );
  }, [completions]);

  // ── 加载态（本地数据，一般不会出现） ──
  if (loading) {
    return (
      <div className="adventure-game-page" style={{ alignItems: 'center', justifyContent: 'center', minHeight: 400 }}>
        <Loader2 size={40} className="spin-icon" />
        <p style={{ color: '#94a3b8', marginTop: 16 }}>加载冒险路线...</p>
      </div>
    );
  }

  // ── 错误态 ──
  if (error) {
    return (
      <div className="adventure-game-page" style={{ alignItems: 'center', justifyContent: 'center', minHeight: 400 }}>
        <p style={{ color: '#dc2626', fontSize: '1rem' }}>{error}</p>
        <button
          className="client-soft-button"
          onClick={() => setError(null)}
          style={{ marginTop: 12 }}
        >
          <RefreshCw size={16} /> 重试
        </button>
        <button className="client-soft-button" onClick={() => navigate('/client')} style={{ marginTop: 8 }}>
          返回首页
        </button>
      </div>
    );
  }

  return (
    <div className="adventure-game-page">
      <div className="adventure-game-hero">
        <div className="adventure-game-copy">
          <button className="client-soft-button" onClick={() => navigate('/client')}>
            返回首页
          </button>
          <span className="adventure-kicker"><Route size={16} /> 主线闯关</span>
          <h1>闯关地图</h1>
          <p>
            {unlockAllStages
              ? '顺序限制已关闭，所有关卡都可以直接挑战。'
              : '沿着老师排好的关卡路线前进。点亮当前关，完成后自动解锁下一关。'}
          </p>
          <p className="adventure-hint">
            每一关都是一小节练习，闯关前会先给学习指导。
            <MusicInfo topic="practice-plan" size={15} className="music-info-inline" />
            不确定怎么开始？点图标看零基础路线。
          </p>
          <label className="adventure-unlock-toggle">
            <input
              type="checkbox"
              checked={unlockAllStages}
              onChange={(event) => setUnlockAllStages(event.target.checked)}
            />
            {unlockAllStages ? <LockOpen size={15} /> : <Lock size={15} />}
            <span>解锁全部关卡（关闭「通过上一关才能解锁下一关」的限制）</span>
          </label>
        </div>
        <div className="adventure-game-progress">
          <div className="adventure-progress-medal">
            <Trophy size={28} />
          </div>
          <div>
            <strong>{completedCount}/{totalLevels}</strong>
            <span>已完成关卡</span>
            <div className="adventure-game-progress-bar">
              <div style={{ width: `${totalLevels > 0 ? (completedCount / totalLevels) * 100 : 0}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* ── 空状态 ── */}
      {stages.length === 0 && (
        <div className="adventure-empty">
          <Music2 size={22} />
          <span>老师还没有配置闯关路线，先去自由练习吧。</span>
          <button className="client-soft-button" onClick={() => navigate('/client/free')} style={{ marginLeft: 'auto' }}>
            去自由练习
          </button>
        </div>
      )}

      {/* ── 关卡路线 ── */}
      {stages.length > 0 && (
        <div className="adventure-quest-board">
          {stages.map((stage, index) => {
            const stageId = stage.id;
            const isCompleted = completedIds.includes(stageId);
            const prevId = index > 0 ? stages[index - 1].id : null;
            const isUnlocked = unlockAllStages || index === 0 || (prevId ? completedIds.includes(prevId) : false);
            const canPlay = isUnlocked && stage.slices.length > 0;
            const hasAttempts = Boolean(completions[stageId]);
            const status = isCompleted ? 'complete' : canPlay ? 'ready' : 'locked';
            const completionInfo = completions[stageId];
            const isUpdated = isCompleted && stage.stageVersion != null
              && (completionInfo?.stageVersion ?? 0) < stage.stageVersion;
            const tone = pathColors[index % pathColors.length];

            const actionLabel = canPlay ? (isCompleted ? '复习' : hasAttempts ? '继续挑战' : '闯关') : '锁定';

            return (
              <button
                key={stageId}
                className={`adventure-quest-card ${status}`}
                disabled={!canPlay}
                onClick={() => navigate(`/client/adventure/quiz/${stageId}`)}
                style={{ '--node-color': tone } as CSSProperties}
              >
                <span className="quest-rail">
                  <span className="quest-orb">
                    {isCompleted ? <Check size={30} /> : canPlay ? <Play size={30} /> : <Lock size={25} />}
                  </span>
                </span>
                <span className="quest-card-body">
                  <strong>
                    {stage.title}
                    {!isCompleted && renderPassCriteria(stage)}
                    {isUpdated && (
                      <span style={{ fontSize: '0.7rem', padding: '1px 7px', borderRadius: '4px', background: '#fff7ed', color: '#ea580c', fontWeight: 700, marginLeft: '6px', verticalAlign: 'middle' }}>
                        已更新
                      </span>
                    )}
                  </strong>
                  <small className={stage.description ? 'quest-desc' : 'quest-placeholder'}>
                    {stage.description || '暂无描述'}
                  </small>
                  {renderCompletionStats(stageId, isCompleted)}
                  {isCompleted && stage.passCriteria?.enabled && (
                    <small style={{ display: 'block', color: '#9ca3af', marginTop: '2px', fontSize: '0.7rem' }}>
                      通关要求 ≥{stage.passCriteria.minAccuracy}%
                    </small>
                  )}
                </span>
                <span className="quest-action">
                  {actionLabel}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
