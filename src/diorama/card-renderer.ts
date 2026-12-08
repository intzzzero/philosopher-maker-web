import { BRAND_CREDIT } from '../data/common-ending';
import { PHILOSOPHERS_BY_ID } from '../data/philosophers';
import type { PersonalizedEnding } from '../engine/types';

export const SHARE_CARD_WIDTH = 1080;
export const SHARE_CARD_HEIGHT = 1920;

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

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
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
 * Renders the standalone dark-edition collectible Philosopher Share Card (1080×1680)
 * featuring the dedicated 16-philosopher painterly illustration, title & school subtitle,
 * 2-paragraph life narrative, personalized run facts (대표 저서 / 마음에 남은 첫 대답 / 가장 큰 영향을 준 사상가),
 * and the dark inset signature quote box.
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
  ctx.fillStyle = '#141311';
  ctx.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);

  // 2. Elevated dark editorial inner card with soft border
  const padX = 24;
  const padY = 24;
  const cardW = SHARE_CARD_WIDTH - padX * 2;
  const cardH = SHARE_CARD_HEIGHT - padY * 2;

  drawRoundedRectPath(ctx, padX, padY, cardW, cardH, 32);
  ctx.fillStyle = '#1D1C19';
  ctx.fill();
  ctx.strokeStyle = '#32302A';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 3. Top HOPPER_40 pixel ending illustration at an exact integer scale (480×360 → ×2 = 960×720), no smoothing
  const innerPad = 36;
  const imgX = padX + innerPad;
  const imgY = padY + innerPad;
  const imgW = cardW - innerPad * 2; // 960px
  const imgH = 720;

  ctx.save();
  const k = illustration ? imgW / illustration.naturalWidth : 0;
  if (illustration && Number.isInteger(k) && illustration.naturalHeight * k === imgH) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(illustration, imgX, imgY, imgW, imgH);
  } else if (illustration) {
    // Cover-fit maintaining aspect ratio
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
    const grad = ctx.createLinearGradient(imgX, imgY, imgX, imgY + imgH);
    grad.addColorStop(0, '#2C342E');
    grad.addColorStop(1, '#1A1C19');
    ctx.fillStyle = grad;
    ctx.fillRect(imgX, imgY, imgW, imgH);
  }

  ctx.restore();
  drawPixelFrame(ctx, imgX, imgY, imgW, imgH, 4);

  // 4. Centered Philosopher Title Block
  const centerX = SHARE_CARD_WIDTH / 2;
  let y = imgY + imgH + 56;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#9D9689';
  ctx.font = '500 24px "Pretendard Variable", pretendard, system-ui, sans-serif';
  ctx.fillText('당신이 키워 낸 철학자', centerX, y);

  y += 74;
  ctx.fillStyle = '#E6D5B8';
  ctx.font = '400 66px ridibatang, "Pretendard Variable", serif';
  ctx.fillText(personalized.ending.title, centerX, y);

  y += 48;
  ctx.fillStyle = '#B5AD9E';
  ctx.font = '500 26px "Pretendard Variable", pretendard, system-ui, sans-serif';
  ctx.fillText(personalized.ending.schoolSubtitle, centerX, y);

  // 5. Divider 1
  y += 38;
  const contentX = imgX;
  const contentW = imgW;
  ctx.fillStyle = '#2F2D27';
  ctx.fillRect(contentX, y, contentW, 2);

  // 6. Two Narrative Bio Paragraphs (left-aligned, generous breathing room)
  y += 50;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#EAE4D9';
  ctx.font = '400 26px "Pretendard Variable", pretendard, system-ui, sans-serif';

  for (const para of personalized.ending.bioParagraphs) {
    const lines = wrapKoreanLines(ctx, para, contentW);
    for (const line of lines) {
      ctx.fillText(line, contentX, y);
      y += 42;
    }
    y += 18;
  }

  // 7. Divider 2
  y += 6;
  ctx.fillStyle = '#2F2D27';
  ctx.fillRect(contentX, y, contentW, 2);

  // 8. Three Personalized Key-Value Life Rows
  y += 52;
  const facts: readonly [string, string][] = [
    ['대표 저서', personalized.profileFacts.representativeBook],
    ['마음에 남은 첫 대답', personalized.profileFacts.firstAnswer],
    ['가장 큰 영향을 준 사상가', personalized.profileFacts.influentialThinker],
  ];

  for (const [label, value] of facts) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9D9689';
    ctx.font = '500 25px "Pretendard Variable", pretendard, system-ui, sans-serif';
    ctx.fillText(label, contentX, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#F3EDE2';
    ctx.font = '600 25px "Pretendard Variable", pretendard, system-ui, sans-serif';
    ctx.fillText(value, contentX + contentW, y);
    y += 52;
  }

  // 9. Dark Inset Signature Quote Box
  y += 14;
  ctx.font = 'italic 400 26px ridibatang, "Pretendard Variable", serif';
  const quoteText = `“${personalized.ending.attitudeSentence}”`;
  const quoteLines = wrapKoreanLines(ctx, quoteText, contentW - 88);
  const quoteBoxH = Math.max(122, quoteLines.length * 42 + 54);

  drawRoundedRectPath(ctx, contentX, y, contentW, quoteBoxH, 18);
  ctx.fillStyle = '#262420';
  ctx.fill();
  ctx.strokeStyle = '#38342D';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#E8DFCE';
  const quoteStartY = y + (quoteBoxH - (quoteLines.length - 1) * 42) / 2 + 9;
  quoteLines.forEach((line, idx) => {
    ctx.fillText(line, centerX, quoteStartY + idx * 42);
  });

  // 10. Small row of the real philosophers this ending resembles (96px portraits ×2, name only)
  y += quoteBoxH + 58;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9D9689';
  ctx.font = '500 22px "Pretendard Variable", pretendard, system-ui, sans-serif';
  ctx.fillText('닮은 길을 걸었던 철학자들', centerX, y);
  y += 26;
  // ×2 when the row and its names clear the footer; otherwise 1:1 (still an integer scale)
  const bust = y + 192 + 56 <= padY + cardH - 72 ? 192 : 96;
  const gap = 48;
  const rowW = philosophers.length * bust + (philosophers.length - 1) * gap;
  philosophers.forEach((p, idx) => {
    const bx = centerX - rowW / 2 + idx * (bust + gap);
    const portrait = portraits[idx] ?? null;
    ctx.fillStyle = '#F1E3C2';
    ctx.fillRect(bx, y, bust, bust);
    if (portrait) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(portrait, bx, y, bust, bust);
    } else {
      ctx.fillStyle = '#1F2A3A';
      ctx.textAlign = 'center';
      ctx.font = '400 44px ridibatang, "Pretendard Variable", serif';
      ctx.fillText(p.nameKo.slice(0, 1), bx + bust / 2, y + bust / 2 + 15);
    }
    drawPixelFrame(ctx, bx, y, bust, bust, 3);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#EAE4D9';
    ctx.font = '500 22px "Pretendard Variable", pretendard, system-ui, sans-serif';
    ctx.fillText(p.nameKo, bx + bust / 2, y + bust + 40);
  });

  // 11. Quiet Brand Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7C766A';
  ctx.font = '600 19px "Pretendard Variable", pretendard, system-ui, sans-serif';
  ctx.fillText(
    `PHILOSOPHER MAKER · ${BRAND_CREDIT.brand} · ${BRAND_CREDIT.tagline}`,
    centerX,
    padY + cardH - 32,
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
