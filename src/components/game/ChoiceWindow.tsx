import { useEffect, useRef } from 'react';
import type { ChoiceDefinition } from '../../engine/index';

const KEYS = ['A', 'B', 'C', 'D'] as const;

interface ChoiceWindowProps {
  readonly title: string;
  readonly choices: readonly Pick<ChoiceDefinition, 'id' | 'label'>[];
  readonly onSelect: (choiceId: string) => void;
}

/**
 * Princess Maker-style command window that opens beside the talk window once the child has asked.
 * Keyboard: arrow keys move focus, Enter/Space selects, A–D / 1–4 pick directly.
 */
export function ChoiceWindow({ title, choices, onSelect }: ChoiceWindowProps) {
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listRef.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }, [choices]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toUpperCase();
      const idx = KEYS.indexOf(k as (typeof KEYS)[number]);
      const num = Number(e.key) - 1;
      const pick = idx >= 0 ? idx : num >= 0 && num < 4 ? num : -1;
      if (pick >= 0 && choices[pick]) {
        e.preventDefault();
        onSelect(choices[pick]!.id);
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const buttons = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? []);
        const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next = (at + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
        buttons[next]?.focus();
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choices, onSelect]);

  return (
    <section
      className="pm-command pm-pixel-frame"
      aria-label={title}
      onClick={(e) => e.stopPropagation()}
    >
      <p className="pm-command__title">{title}</p>
      <div className="pm-command__list" role="group" ref={listRef}>
        {choices.map((choice, idx) => (
          <button
            key={choice.id}
            type="button"
            className="pm-command__item"
            onClick={() => onSelect(choice.id)}
          >
            <span className="pm-command__key" aria-hidden="true">
              {KEYS[idx]}
            </span>
            <span className="pm-command__label">{choice.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
