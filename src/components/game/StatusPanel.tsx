import { useMemo, useState } from 'react';
import { deriveRoomState, TRAIT_IDS, TRAIT_LABELS_KO, type GameState, type TraitId } from '../../engine/index';

interface StatusPanelProps {
  readonly id: string;
  readonly open: boolean;
  readonly gameState: GameState;
  readonly boosted: readonly { trait: TraitId; amount: number }[];
  readonly onClose: () => void;
}

/** Princess Maker-style status window: trait bars + memory log. Opened on demand from the top bar. */
export function StatusPanel({ id, open, gameState, boosted, onClose }: StatusPanelProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const room = useMemo(() => deriveRoomState(gameState), [gameState]);
  const boostedSet = useMemo(() => new Set(boosted.map((b) => b.trait)), [boosted]);

  if (!open) return null;

  return (
    <aside id={id} className="pm-status pm-pixel-frame" aria-label="성장 상태창">
      <div className="pm-status__head">
        <h2 className="pm-panel__title">상태창</h2>
        <button type="button" className="pm-icon-btn" onClick={onClose}>
          닫기
        </button>
      </div>

      <section className="pm-panel">
        <div className="pm-panel__head">
          <h3 className="pm-panel__title">사유 성향</h3>
        </div>
        <div className="pm-stats-list">
          {TRAIT_IDS.map((trait) => {
            const value = gameState.traits[trait];
            const pct = Math.min(100, Math.round((value / 12) * 100));
            return (
              <div key={trait} className={`pm-stat-row${boostedSet.has(trait) ? ' pm-stat-row--boosted' : ''}`}>
                <span className="pm-stat-row__label">{TRAIT_LABELS_KO[trait]}</span>
                <div
                  className="pm-stat-row__track"
                  role="progressbar"
                  aria-label={TRAIT_LABELS_KO[trait]}
                  aria-valuenow={value}
                  aria-valuemin={0}
                  aria-valuemax={12}
                >
                  <div className="pm-stat-row__fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="pm-stat-row__val">{value}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="pm-panel">
        <div className="pm-panel__head">
          <h3 className="pm-panel__title">쌓인 기억</h3>
          <span className="pm-panel__sub">{room.props.length}/6 기록</span>
        </div>
        <div className="pm-memories">
          {room.props.length === 0 ? (
            <p className="pm-memory-empty">아이와 나눈 대답이 방 안의 물건으로 하나씩 남습니다.</p>
          ) : (
            room.props.map((prop) => {
              const isOpen = expanded === prop.slotId;
              return (
                <button
                  key={prop.slotId}
                  type="button"
                  className={`pm-memory-item${isOpen ? ' pm-memory-item--open' : ''}`}
                  onClick={() => setExpanded((prev) => (prev === prop.slotId ? null : prop.slotId))}
                  aria-expanded={isOpen}
                >
                  <span className="pm-memory-item__top">
                    <span className="pm-memory-item__name">{prop.name}</span>
                    <span className="pm-memory-item__age">{prop.age}세</span>
                  </span>
                  {isOpen && <p className="pm-memory-item__note">“{prop.inspectMemory}”</p>}
                </button>
              );
            })
          )}
        </div>
      </section>
    </aside>
  );
}
