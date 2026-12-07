import { BRAND_CREDIT } from '../data/common-ending';
import type { PersonalizedEnding } from '../engine/types';
import { createClockState } from './clock';
import { renderDioramaFrame } from './compositor';
import { resolveEndingSeasonPreset } from './lighting';
import { CARD_HEIGHT, CARD_WIDTH, DIORAMA_HEIGHT, DIORAMA_WIDTH } from './types';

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
 * Shared Canvas 2D personalized 30-year-old result card renderer (1080x1350, 4:5).
 * Reuses the exact same 8-layer pixel compositor scaled by integer 3x (960x540)
 * inside the PHILOSOZZY Paper/Ink/Jazz Blue editorial sheet.
 */
export async function renderResultCardCanvas(
  personalized: PersonalizedEnding,
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const cardCanvas = document.createElement('canvas');
  cardCanvas.width = CARD_WIDTH;
  cardCanvas.height = CARD_HEIGHT;
  const ctx = cardCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable for result card rendering.');
  }

  // 1. PHILOSOZZY Paper sheet background & crisp square outer border
  ctx.fillStyle = '#F5F5F2';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  const margin = 60;
  ctx.strokeStyle = '#D8D8D3';
  ctx.lineWidth = 2;
  ctx.strokeRect(margin, margin, CARD_WIDTH - margin * 2, CARD_HEIGHT - margin * 2);

  // 2. Top editorial header metadata
  ctx.fillStyle = '#002B72';
  ctx.font = '700 22px "Pretendard Variable", pretendard, system-ui, sans-serif';
  ctx.fillText('PHILOSOZZY · PHILOSOPHER MAKER', margin + 28, margin + 52);

  ctx.fillStyle = '#6F6F6F';
  ctx.font = '600 20px "Pretendard Variable", pretendard, system-ui, sans-serif';
  const journeyMeta = `8세 → 30세 · ${personalized.ending.roomSeasonLabel}`;
  const metaWidth = ctx.measureText(journeyMeta).width;
  ctx.fillText(journeyMeta, CARD_WIDTH - margin - 28 - metaWidth, margin + 52);

  // Hairline divider
  ctx.fillStyle = '#D8D8D3';
  ctx.fillRect(margin, margin + 74, CARD_WIDTH - margin * 2, 2);

  // 3. Render 30yo personalized room via the EXACT same 8-layer compositor (integer 3x: 960x540)
  const offscreen = document.createElement('canvas');
  offscreen.width = DIORAMA_WIDTH;
  offscreen.height = DIORAMA_HEIGHT;
  const offCtx = offscreen.getContext('2d');
  if (!offCtx) {
    throw new Error('Offscreen Canvas 2D context unavailable.');
  }

  const preset = resolveEndingSeasonPreset(personalized.ending.roomSeason);
  const frozenClock = createClockState({
    timeOfDay: preset.timeOfDay,
    seasonProgress: 8,
    age: 30,
    reducedMotion: true,
  });

  renderDioramaFrame(offCtx, frozenClock, {
    scene: 'room',
    props: personalized.roomState.props,
    treeGrowthStage: 4,
    characterGrowthStage: 3,
    endingSeason: personalized.ending.roomSeason,
  });

  const frameX = margin;
  const frameY = margin + 96;
  const frameW = DIORAMA_WIDTH * 3; // 960px exact integer scale
  const frameH = DIORAMA_HEIGHT * 3; // 540px exact integer scale

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(offscreen, 0, 0, DIORAMA_WIDTH, DIORAMA_HEIGHT, frameX, frameY, frameW, frameH);
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 2;
  ctx.strokeRect(frameX, frameY, frameW, frameH);

  // 4. Lower editorial block: Title + Living Attitude Sentence + 2-line bio
  const textX = margin + 32;
  const textMaxW = CARD_WIDTH - (margin + 32) * 2;
  let cursorY = frameY + frameH + 62;

  ctx.fillStyle = '#6F6F6F';
  ctx.font = '600 20px "Pretendard Variable", pretendard, system-ui, sans-serif';
  ctx.fillText('당신이 키워낸 철학자', textX, cursorY);

  cursorY += 64;
  ctx.fillStyle = '#111111';
  ctx.font = '400 54px ridibatang, "Pretendard Variable", serif';
  ctx.fillText(personalized.ending.title, textX, cursorY);

  cursorY += 54;
  ctx.fillStyle = '#002B72';
  ctx.fillRect(textX, cursorY - 26, 44, 3);

  ctx.fillStyle = '#111111';
  ctx.font = '400 30px ridibatang, "Pretendard Variable", serif';
  const attitudeLines = wrapKoreanLines(
    ctx,
    `“${personalized.ending.attitudeSentence}”`,
    textMaxW,
  );
  for (const line of attitudeLines) {
    cursorY += 44;
    ctx.fillText(line, textX, cursorY);
  }

  // Personalized 2-line excerpt
  cursorY += 36;
  ctx.fillStyle = '#6F6F6F';
  ctx.font = '400 23px ridibatang, "Pretendard Variable", serif';
  const bioExcerpt = personalized.summaryLines.slice(1, 3).join(' ');
  const bioLines = wrapKoreanLines(ctx, bioExcerpt, textMaxW).slice(0, 3);
  for (const line of bioLines) {
    cursorY += 36;
    ctx.fillText(line, textX, cursorY);
  }

  // 5. Footer brand signature
  const footerY = CARD_HEIGHT - margin - 34;
  ctx.fillStyle = '#D8D8D3';
  ctx.fillRect(margin, footerY - 46, CARD_WIDTH - margin * 2, 2);

  ctx.fillStyle = '#111111';
  ctx.font = '700 20px "Pretendard Variable", pretendard, system-ui, sans-serif';
  ctx.fillText(BRAND_CREDIT.brand, textX, footerY);

  ctx.fillStyle = '#6F6F6F';
  ctx.font = '400 20px ridibatang, "Pretendard Variable", serif';
  const tagWidth = ctx.measureText(BRAND_CREDIT.tagline).width;
  ctx.fillText(BRAND_CREDIT.tagline, CARD_WIDTH - margin - 32 - tagWidth, footerY);

  return cardCanvas;
}

export async function renderResultCardBlob(personalized: PersonalizedEnding): Promise<Blob> {
  const canvas = await renderResultCardCanvas(personalized);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode result card PNG blob.'));
    }, 'image/png');
  });
}
