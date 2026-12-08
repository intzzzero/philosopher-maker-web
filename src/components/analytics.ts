/**
 * GA4 funnel events (AGENTS.md §8).
 *
 * Only event names and stable IDs leave the browser — never choice text, child replies or
 * diary prose. The single ID-bearing param is `ending_id` on `game_complete`, which the user
 * approved for ending-distribution counts.
 *
 * `window.gtag` exists only in production builds (see `src/pages/index.astro`), so every call
 * here is a silent no-op in dev, tests and with blockers.
 */

export type GameEvent =
  | { name: 'game_start'; resumed: boolean }
  | { name: 'game_complete'; endingId: string }
  | { name: 'card_download' }
  | { name: 'card_share'; withFile: boolean };

type Gtag = (command: 'event', name: string, params?: Record<string, string | boolean>) => void;

export function trackGameEvent(event: GameEvent): void {
  if (typeof window === 'undefined') return;
  const gtag = (window as Window & { gtag?: Gtag }).gtag;
  if (!gtag) return;
  switch (event.name) {
    case 'game_start':
      gtag('event', 'game_start', { resumed: event.resumed });
      break;
    case 'game_complete':
      gtag('event', 'game_complete', { ending_id: event.endingId });
      break;
    case 'card_download':
      gtag('event', 'card_download');
      break;
    case 'card_share':
      gtag('event', 'card_share', { with_file: event.withFile });
      break;
  }
}
