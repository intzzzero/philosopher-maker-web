import { BRAND_CREDIT } from '../data/common-ending';
import type { PersonalizedEnding } from '../engine/types';

export const SHARE_CARD_WIDTH = 1080;
export const SHARE_CARD_HEIGHT = 1680;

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
 * 2-paragraph life narrative, personalized run facts (대표 저서 / 평생의 취미 / 가장 큰 영향을 준 스승),
 * and the dark inset signature quote box.
 */
export async function renderResultCardCanvas(
  personalized: PersonalizedEnding,
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const illustration = await loadImage(personalized.ending.illustrationPath);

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
  const padX = 48;
  const padY = 48;
  const cardW = SHARE_CARD_WIDTH - padX * 2;
  const cardH = SHARE_CARD_HEIGHT - padY * 2;

  drawRoundedRectPath(ctx, padX, padY, cardW, cardH, 32);
  ctx.fillStyle = '#1D1C19';
  ctx.fill();
  ctx.strokeStyle = '#32302A';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 3. Top framed 4:3 Philosopher Portrait Illustration
  const innerPad = 44;
  const imgX = padX + innerPad;
  const imgY = padY + innerPad;
  const imgW = cardW - innerPad * 2; // 896px
  const imgH = 640;

  ctx.save();
  drawRoundedRectPath(ctx, imgX, imgY, imgW, imgH, 24);
  ctx.clip();

  if (illustration) {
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

  // Subtle bottom vignette for seamless blend into dark card
  const vig = ctx.createLinearGradient(0, imgY + imgH - 110, 0, imgY + imgH);
  vig.addColorStop(0, 'rgba(29, 28, 25, 0)');
  vig.addColorStop(1, 'rgba(29, 28, 25, 0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(imgX, imgY + imgH - 110, imgW, 110);
  ctx.restore();

  drawRoundedRectPath(ctx, imgX, imgY, imgW, imgH, 24);
  ctx.strokeStyle = 'rgba(217, 188, 126, 0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 4. Centered Philosopher Title Block
  const centerX = SHARE_CARD_WIDTH / 2;
  let y = imgY + imgH + 56;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#9D9689';
  ctx.font = '500 24px "Pretendard Variable", pretendard, system-ui, sans-serif';
  ctx.fillText('당신이 키워낸 철학자', centerX, y);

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
    ['평생의 취미', personalized.profileFacts.lifelongHobby],
    ['가장 큰 영향을 준 스승', personalized.profileFacts.influentialTeacher],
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

  // 10. Quiet Brand Footer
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
