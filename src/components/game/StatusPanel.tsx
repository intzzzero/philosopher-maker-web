import { useEffect, useMemo, useRef, useState } from 'react';
import { CONVERSATIONS } from '../../data/conversations';
import { deriveRoomState, TRAIT_IDS, TRAIT_LABELS_KO, type GameState, type TraitId } from '../../engine/index';
import type { ConversationChoicesRecord } from '../run-storage';

interface StatusPanelProps {
  readonly id: string;
  readonly open: boolean;
  readonly gameState: GameState;
  readonly conversationChoices: ConversationChoicesRecord;
  readonly boosted: readonly { trait: TraitId; amount: number }[];
  readonly latestPropId?: string | null;
  readonly onClose: () => void;
}

/** Princess Maker-style status window: trait bars, 6-slot memories, and intermediate conversation log. */
export function StatusPanel({
  id,
  open,
  gameState,
  conversationChoices,
  boosted,
  latestPropId,
  onClose,
}: StatusPanelProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const room = useMemo(() => deriveRoomState(gameState), [gameState]);
  const boostedSet = useMemo(() => new Set(boosted.map((b) => b.trait)), [boosted]);

  const recordedConversations = useMemo(
    () =>
      CONVERSATIONS.flatMap((conv) => {
        const pickedId = conversationChoices[conv.id];
        if (!pickedId) return [];
        const picked = conv.choices.find((c) => c.id === pickedId);
        return picked ? [{ conv, picked }] : [];
      }),
    [conversationChoices],
  );

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <aside id={id} className="pm-status pm-pixel-frame" aria-label="성장 상태창">
      <div className="pm-status__head">
        <h2 className="pm-panel__title">상태창</h2>
        <button ref={closeBtnRef} type="button" className="pm-icon-btn" onClick={onClose}>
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
            <p className="pm-memory-empty">아이에게 건넨 대답이 방 안의 물건으로 하나씩 남습니다.</p>
          ) : (
            room.props.map((prop) => {
              const isOpen = expanded === prop.slotId;
              const isFresh = latestPropId === prop.propId;
              return (
                <button
                  key={prop.slotId}
                  type="button"
                  className={`pm-memory-item${isOpen ? ' pm-memory-item--open' : ''}${isFresh ? ' pm-memory-item--fresh' : ''}`}
                  onClick={() => setExpanded((prev) => (prev === prop.slotId ? null : prop.slotId))}
                  aria-expanded={isOpen}
                >
                  <span className="pm-memory-item__top">
                    <span className="pm-memory-item__name">{prop.name}</span>
                    <span className="pm-memory-item__age">{prop.age}세</span>
                  </span>
                  {isOpen && <p className="pm-memory-item__note">{prop.inspectMemory}</p>}
                </button>
              );
            })
          )}
        </div>
      </section>

      {recordedConversations.length > 0 && (
        <section className="pm-panel">
          <div className="pm-panel__head">
            <h3 className="pm-panel__title">성장 사이의 대화</h3>
            <span className="pm-panel__sub">{recordedConversations.length}/4 기록</span>
          </div>
          <div className="pm-memories">
            {recordedConversations.map(({ conv, picked }) => {
              const isOpen = expanded === conv.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  className={`pm-memory-item${isOpen ? ' pm-memory-item--open' : ''}`}
                  onClick={() => setExpanded((prev) => (prev === conv.id ? null : conv.id))}
                  aria-expanded={isOpen}
                >
                  <span className="pm-memory-item__top">
                    <span className="pm-memory-item__name">{conv.topic}</span>
                    <span className="pm-memory-item__age">{conv.age}세</span>
                  </span>
                  {isOpen && <p className="pm-memory-item__note">{picked.childReply}</p>}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </aside>
  );
}
