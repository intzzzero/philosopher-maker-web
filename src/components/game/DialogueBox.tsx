import { useState, type ReactNode } from 'react';

export type FaceExpression = 'neutral' | 'curious' | 'pushback';

/** Child face illustration path for a growth stage + expression (HOPPER_40 160×160 bust). */
export function faceSrc(stage: 0 | 1 | 2 | 3, expression: FaceExpression): string {
  return `/pixel/faces/child_${stage}_${expression}.png`;
}

interface DialogueBoxProps {
  /** Speaker name plate; null renders a narration window without a face (Princess Maker narration). */
  readonly speaker: string | null;
  readonly face: { readonly stage: 0 | 1 | 2 | 3; readonly expression: FaceExpression } | null;
  readonly text: string;
  readonly typedCount: number;
  readonly tag?: string;
  readonly tagTone?: 'default' | 'pushback';
  readonly footnote?: string;
  readonly extra?: ReactNode;
  readonly showAdvance: boolean;
  readonly onAdvance: () => void;
}

/**
 * Princess Maker-style talk window: framed face illustration on the left, name plate, text window
 * with stable-height typewriter reveal and a blinking ▼ advance marker.
 */
export function DialogueBox({
  speaker,
  face,
  text,
  typedCount,
  tag,
  tagTone = 'default',
  footnote,
  extra,
  showAdvance,
  onAdvance,
}: DialogueBoxProps) {
  const [faceFailed, setFaceFailed] = useState<string | null>(null);
  const src = face ? faceSrc(face.stage, face.expression) : null;
  const resolvedSrc = src && faceFailed === src && face ? faceSrc(face.stage, 'neutral') : src;
  const done = typedCount >= text.length;

  return (
    <section
      className={`pm-talk${face ? '' : ' pm-talk--narration'}`}
      aria-label={speaker ? `${speaker}의 말` : '이야기'}
      onClick={(e) => {
        e.stopPropagation();
        onAdvance();
      }}
    >
      {face && resolvedSrc && (
        <div className="pm-talk__face pm-pixel-frame">
          <img
            src={resolvedSrc}
            alt=""
            width={160}
            height={160}
            onError={() => setFaceFailed(src)}
          />
        </div>
      )}
      <div className="pm-talk__window pm-pixel-frame">
        {(speaker || tag) && (
          <div className="pm-talk__head">
            {speaker && <span className="pm-talk__name">{speaker}</span>}
            {tag && (
              <span className={`pm-talk__tag${tagTone === 'pushback' ? ' pm-talk__tag--pushback' : ''}`}>
                {tag}
              </span>
            )}
          </div>
        )}
        <p className="pm-talk__text" aria-live="polite">
          <span className="pm-talk__ghost" aria-hidden="true">
            {text}
          </span>
          <span className="pm-talk__typed" aria-hidden="true">
            {text.slice(0, typedCount)}
          </span>
          <span className="pm-sr-only">{text}</span>
        </p>
        {done && footnote && <p className="pm-talk__footnote">{footnote}</p>}
        {done && extra}
        {showAdvance && done && (
          <button
            type="button"
            className="pm-talk__advance"
            aria-label="다음"
            onClick={(e) => {
              e.stopPropagation();
              onAdvance();
            }}
          >
            ▼
          </button>
        )}
      </div>
    </section>
  );
}
