import { BRAND_CREDIT } from '../data/common-ending';
import { PHILOSOPHERS_BY_ID } from '../data/philosophers';
import type { PersonalizedEnding } from '../engine/types';

export const SHARE_CARD_WIDTH = 1080;
export const SHARE_CARD_HEIGHT = 1920;

export interface CardLayoutMetrics {
  readonly cardTop: number;
  readonly cardHeight: number;
  readonly imgY: number;
  readonly imgHeight: number;
  readonly eyebrowY: number;
  readonly titleY: number;
  readonly schoolY: number;
  readonly divider1Y: number;
  readonly bioStartY: number;
  readonly bioLineStep: number;
  readonly bioParaGap: number;
  readonly divider2Y: number;
  readonly factsStartY: number;
  readonly factRowStep: number;
  readonly quoteBoxY: number;
  readonly quoteBoxHeight: number;
  readonly quoteLineStep: number;
  readonly figuresLabelY: number;
  readonly figuresBustY: number;
  readonly bustSize: 96 | 192;
  readonly bustGap: number;
  readonly figuresRowWidth: number;
  readonly figuresBottomY: number;
  readonly footerBaselineY: number;
  readonly fitsFooter: boolean;
  readonly fitsWidth: boolean;
}

/**
 * Pure vertical/horizontal layout solver for the 1080×1920 share card.
 * Keeps integer-scaled portraits (×2 = 192px, or 1:1 = 96px fallback) cleanly above the brand footer
 * across 3- and 4-figure rows without overflow, compacting inter-section gaps on extra-long copy.
 */
export function computeCardLayout(params: {
  readonly bioLineCounts: readonly number[];
  readonly quoteLineCount: number;
  readonly figureCount: number;
}): CardLayoutMetrics {
  const padY = 24;
  const cardH = SHARE_CARD_HEIGHT - padY * 2;
  const innerPad = 36;
  const contentW = SHARE_CARD_WIDTH - (24 + innerPad) * 2; // 960px
  const imgY = padY + innerPad;
  const imgHeight = 720;

  const totalBioLines = params.bioLineCounts.reduce((acc, n) => acc + n, 0);
  const compact = totalBioLines >= 6 || params.quoteLineCount >= 3;

  const bioLineStep = compact ? 34 : 40;
  const bioParaGap = compact ? 10 : 14;
  const factRowStep = compact ? 40 : 48;
  const quoteLineStep = compact ? 34 : 40;

  const eyebrowY = imgY + imgHeight + (compact ? 42 : 52);
  const titleY = eyebrowY + (compact ? 64 : 72);
  const schoolY = titleY + (compact ? 38 : 44);
  const divider1Y = schoolY + (compact ? 24 : 34);
  const bioStartY = divider1Y + (compact ? 36 : 46);
  let y = bioStartY;

  for (const lineCount of params.bioLineCounts) {
    y += lineCount * bioLineStep + bioParaGap;
  }

  const divider2Y = y + 2;
  const factsStartY = divider2Y + (compact ? 36 : 46);
  y = factsStartY + 3 * factRowStep;

  const quoteBoxY = y + (compact ? 4 : 10);
  const quoteBoxHeight = Math.max(compact ? 92 : 108, params.quoteLineCount * quoteLineStep + (compact ? 34 : 48));

  const figuresLabelY = quoteBoxY + quoteBoxHeight + (compact ? 32 : 48);
  const figuresBustY = figuresLabelY + (compact ? 18 : 24);
  const footerBaselineY = padY + cardH - 30;
  const safeFooterTop = footerBaselineY - 26;

  const bustGap = params.figureCount >= 4 ? 36 : 48;
  const bustSize: 96 | 192 = figuresBustY + 192 + 44 <= safeFooterTop ? 192 : 96;
  const figuresRowWidth =
    params.figureCount * bustSize + Math.max(0, params.figureCount - 1) * bustGap;
  const figuresBottomY = figuresBustY + bustSize + 38;

  return {
    cardTop: padY,
    cardHeight: cardH,
    imgY,
    imgHeight,
    eyebrowY,
    titleY,
    schoolY,
    divider1Y,
    bioStartY,
    bioLineStep,
    bioParaGap,
    divider2Y,
    factsStartY,
    factRowStep,
    quoteBoxY,
    quoteBoxHeight,
    quoteLineStep,
    figuresLabelY,
    figuresBustY,
    bustSize,
    bustGap,
    figuresRowWidth,
    figuresBottomY,
    footerBaselineY,
    fitsFooter: figuresBottomY <= safeFooterTop,
    fitsWidth: figuresRowWidth <= contentW,
  };
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Stepped pixel frame in HOPPER_40 (ink / ochre / umber / ink), drawn outside the given box. */
function drawPixelFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  px: number,
): void {
  const rings = ['#1B1E23', '#D9B26F', '#8C6A3C', '#1B1E23'];
  rings.forEach((color, i) => {
    const o = (i + 1) * px;
    ctx.fillStyle = color;
    ctx.fillRect(x - o, y - o, w + o * 2, px);
    ctx.fillRect(x - o, y + h + o - px, w + o * 2, px);
    ctx.fillRect(x - o, y - o, px, h + o * 2);
    ctx.fillRect(x + w + o - px, y - o, px, h + o * 2);
  });
}

function wrapKoreanLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Renders the square dark-study collectible Philosopher Share Card (1080×1920)
 * matching the outer editorial sheet: crisp square borders, integer-scaled HOPPER_40
 * ending illustration (×2 = 960×720), bio, run facts, attitude quote, and kindred figures row.
 */
export async function renderResultCardCanvas(
  personalized: PersonalizedEnding,
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const philosophers = personalized.ending.philosopherIds.map((id) => PHILOSOPHERS_BY_ID[id]);
  const [illustration, ...portraits] = await Promise.all([
    loadImage(personalized.ending.illustrationPath),
    ...philosophers.map((p) => (p.portraitPath ? loadImage(p.portraitPath) : Promise.resolve(null))),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = SHARE_CARD_WIDTH;
  canvas.height = SHARE_CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable for result card rendering.');
  }

  // 1. Deep warm charcoal outer canvas
  ctx.fillStyle = '#121210';
  ctx.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);

  // 2. Square dark editorial inner card with crisp hairline border
  const padX = 24;
  const padY = 24;
  const cardW = SHARE_CARD_WIDTH - padX * 2;
  const cardH = SHARE_CARD_HEIGHT - padY * 2;
  const innerPad = 36;
  const contentX = padX + innerPad;
  const contentW = cardW - innerPad * 2; // 960px

  ctx.fillStyle = '#1B1A17';
  ctx.fillRect(padX, padY, cardW, cardH);
  ctx.strokeStyle = '#554E42';
  ctx.lineWidth = 2;
  ctx.strokeRect(padX + 1, padY + 1, cardW - 2, cardH - 2);

  // Measure wrapped text lines up front to solve vertical layout deterministically
  ctx.font = '400 25px "Pretendard Variable", pretendard, system-ui, sans-serif';
  const wrappedBio = personalized.ending.bioParagraphs.map((para) =>
    wrapKoreanLines(ctx, para, contentW),
  );
  ctx.font = '400 26px ridibatang, "Pretendard Variable", serif';
  const quoteText = `“${personalized.ending.attitudeSentence}”`;
  const quoteLines = wrapKoreanLines(ctx, quoteText, contentW - 88);

  const layout = computeCardLayout({
    bioLineCounts: wrappedBio.map((lines) => lines.length),
    quoteLineCount: quoteLines.length,
    figureCount: philosophers.length,
  });

  // 3. Top HOPPER_40 pixel ending illustration at exact integer scale (480×360 → ×2 = 960×720)
  const imgX = contentX;
  const imgY = layout.imgY;
  const imgW = contentW;
  const imgH = layout.imgHeight;

  ctx.save();
  const k = illustration ? imgW / illustration.naturalWidth : 0;
  if (illustration && Number.isInteger(k) && illustration.naturalHeight * k === imgH) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(illustration, imgX, imgY, imgW, imgH);
  } else if (illustration) {
    const srcRatio = illustration.naturalWidth / illustration.naturalHeight;
    const dstRatio = imgW / imgH;
    let sx = 0;
    let sy = 0;
    let sw = illustration.naturalWidth;
    let sh = illustration.naturalHeight;
    if (srcRatio > dstRatio) {
      sw = illustration.naturalHeight * dstRatio;
      sx = (illustration.naturalWidth - sw) / 2;
    } else {
      sh = illustration.naturalWidth / dstRatio;
      sy = (illustration.naturalHeight - sh) / 2;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(illustration, sx, sy, sw, sh, imgX, imgY, imgW, imgH);
  } else {
    ctx.fillStyle = '#1F2A3A';
    ctx.fillRect(imgX, imgY, imgW, imgH);
  }
  ctx.restore();
  drawPixelFrame(ctx, imgX, imgY, imgW, imgH, 4);

  // 4. Centered Philosopher Title Block
  const centerX = SHARE_CARD_WIDTH / 2;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#A0988B';
  ctx.font = '500 24px "Pretendard Variable", pretendard, system-ui, sans-serif';
  ctx.fillText('당신이 키워 낸 철학자', centerX, layout.eyebrowY);

  ctx.fillStyle = '#E6D5B8';
  ctx.font = '400 64px ridibatang, "Pretendard Variable", serif';
  ctx.fillText(personalized.ending.title, centerX, layout.titleY);

  ctx.fillStyle = '#B5AD9E';
  ctx.font = '500 25px "Pretendard Variable", pretendard, system-ui, sans-serif';
  ctx.fillText(personalized.ending.schoolSubtitle, centerX, layout.schoolY);

  // 5. Divider 1
  ctx.fillStyle = '#312E28';
  ctx.fillRect(contentX, layout.divider1Y, contentW, 2);

  // 6. Two Narrative Bio Paragraphs
  let y = layout.bioStartY;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#EAE4D9';
  ctx.font = '400 25px "Pretendard Variable", pretendard, system-ui, sans-serif';

  for (const lines of wrappedBio) {
    for (const line of lines) {
      ctx.fillText(line, contentX, y);
      y += layout.bioLineStep;
    }
    y += layout.bioParaGap;
  }

  // 7. Divider 2
  ctx.fillStyle = '#312E28';
  ctx.fillRect(contentX, layout.divider2Y, contentW, 2);

  // 8. Three Personalized Key-Value Life Rows
  y = layout.factsStartY;
  const facts: readonly [string, string][] = [
    ['대표 저서', personalized.profileFacts.representativeBook],
    ['마음에 남은 첫 대답', personalized.profileFacts.firstAnswer],
    ['가장 큰 영향을 준 사상가', personalized.profileFacts.influentialThinker],
  ];

  for (const [label, value] of facts) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9D9689';
    ctx.font = '500 24px "Pretendard Variable", pretendard, system-ui, sans-serif';
    ctx.fillText(label, contentX, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#F3EDE2';
    ctx.font = '600 24px "Pretendard Variable", pretendard, system-ui, sans-serif';
    ctx.fillText(value, contentX + contentW, y);
    y += layout.factRowStep;
  }

  // 9. Square Inset Signature Quote Box with Gold Left Rule
  ctx.fillStyle = '#23211D';
  ctx.fillRect(contentX, layout.quoteBoxY, contentW, layout.quoteBoxHeight);
  ctx.strokeStyle = '#3C3830';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(contentX, layout.quoteBoxY, contentW, layout.quoteBoxHeight);
  ctx.fillStyle = '#DEC38C';
  ctx.fillRect(contentX, layout.quoteBoxY, 5, layout.quoteBoxHeight);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#E8DFCE';
  ctx.font = '400 26px ridibatang, "Pretendard Variable", serif';
  const quoteStartY =
    layout.quoteBoxY + (layout.quoteBoxHeight - (quoteLines.length - 1) * layout.quoteLineStep) / 2 + 9;
  quoteLines.forEach((line, idx) => {
    ctx.fillText(line, centerX, quoteStartY + idx * layout.quoteLineStep);
  });

  // 10. Kindred Figures Row (96px portraits ×2 or 1:1, name only)
  ctx.textAlign = 'center';
  ctx.fillStyle = '#A0988B';
  ctx.font = '500 22px "Pretendard Variable", pretendard, system-ui, sans-serif';
  ctx.fillText('닮은 길을 걸었던 사람들', centerX, layout.figuresLabelY);

  const bust = layout.bustSize;
  const gap = layout.bustGap;
  const rowW = layout.figuresRowWidth;
  philosophers.forEach((p, idx) => {
    const bx = centerX - rowW / 2 + idx * (bust + gap);
    const portrait = portraits[idx] ?? null;
    ctx.fillStyle = '#F1E3C2';
    ctx.fillRect(bx, layout.figuresBustY, bust, bust);
    if (portrait) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(portrait, bx, layout.figuresBustY, bust, bust);
    } else {
      ctx.fillStyle = '#1F2A3A';
      ctx.textAlign = 'center';
      ctx.font = '400 44px ridibatang, "Pretendard Variable", serif';
      ctx.fillText(p.nameKo.slice(0, 1), bx + bust / 2, layout.figuresBustY + bust / 2 + 15);
    }
    drawPixelFrame(ctx, bx, layout.figuresBustY, bust, bust, 3);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#EAE4D9';
    ctx.font = '500 21px "Pretendard Variable", pretendard, system-ui, sans-serif';
    ctx.fillText(p.nameKo, bx + bust / 2, layout.figuresBustY + bust + 36);
  });

  // 11. Quiet Brand Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7C766A';
  ctx.font = '600 19px "Pretendard Variable", pretendard, system-ui, sans-serif';
  ctx.fillText(
    `PHILOSOPHER MAKER · ${BRAND_CREDIT.brand} · ${BRAND_CREDIT.tagline}`,
    centerX,
    layout.footerBaselineY,
  );

  ctx.textAlign = 'left';
  return canvas;
}

export async function renderResultCardBlob(personalized: PersonalizedEnding): Promise<Blob> {
  const canvas = await renderResultCardCanvas(personalized);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to export result card PNG blob.'));
          return;
        }
        resolve(blob);
      },
      'image/png',
      1,
    );
  });
}
