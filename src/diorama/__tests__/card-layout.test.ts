import { describe, expect, it } from 'vitest';
import { ENDINGS } from '../../data/endings';
import { computeCardLayout, SHARE_CARD_WIDTH } from '../card-renderer';

/** Conservative Korean line-wrap estimator at 25–26px across 960px / 872px width (~34–38 chars/line). */
function estimateWrappedLines(text: string, charsPerLine: number): number {
  return Math.max(1, Math.ceil(text.length / charsPerLine));
}

describe('1080×1920 result card layout invariants', () => {
  it('fits every one of the 16 endings (including 3- and 4-figure rows) above the brand footer without overflow', () => {
    for (const ending of ENDINGS) {
      const bioLineCounts = ending.bioParagraphs.map((para) => estimateWrappedLines(para, 34));
      const quoteLineCount = estimateWrappedLines(`“${ending.attitudeSentence}”`, 30);
      const layout = computeCardLayout({
        bioLineCounts,
        quoteLineCount,
        figureCount: ending.philosopherIds.length,
      });

      expect(layout.fitsFooter, `${ending.id} vertical fit`).toBe(true);
      expect(layout.fitsWidth, `${ending.id} horizontal fit`).toBe(true);
      expect(layout.figuresRowWidth, `${ending.id} row width`).toBeLessThanOrEqual(SHARE_CARD_WIDTH - 120);
      expect(layout.figuresBottomY, `${ending.id} clears footer`).toBeLessThan(layout.footerBaselineY - 24);
    }
  });

  it('gracefully falls back to 1:1 (96px) busts if bio text is unusually tall, staying integer-scaled', () => {
    const tight = computeCardLayout({
      bioLineCounts: [4, 4],
      quoteLineCount: 3,
      figureCount: 4,
    });
    expect(tight.bustSize).toBe(96);
    expect(tight.fitsFooter).toBe(true);
    expect(tight.fitsWidth).toBe(true);
  });
});
