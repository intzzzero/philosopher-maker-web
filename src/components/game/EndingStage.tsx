import { useEffect, useRef, type ReactNode } from 'react';
import type { EndingSeasonId } from '../../engine/types';

export const ENDING_PLATE_WIDTH = 480;
export const ENDING_PLATE_HEIGHT = 360;

interface EndingStageProps {
  readonly src: string;
  readonly alt: string;
  readonly season: EndingSeasonId;
  readonly reducedMotion: boolean;
  readonly children?: ReactNode;
}

function wrap01(v: number): number {
  const m = v % 1;
  return m < 0 ? m + 1 : m;
}

/**
 * Renders the 480×360 HOPPER_40 ending illustration at integer pixel fidelity with extremely subtle
 * seasonal pixel atmosphere (petals, autumn leaves, sunlit motes, or winter snow).
 */
export function EndingStage({ src, alt, season, reducedMotion, children }: EndingStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.decoding = 'async';
    img.src = src;

    let raf = 0;
    const startTs = performance.now();

    const draw = (now: number) => {
      if (!document.hidden && img.complete && img.naturalWidth > 0) {
        const phase = reducedMotion ? 0 : (now - startTs) / 1000;
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, ENDING_PLATE_WIDTH, ENDING_PLATE_HEIGHT);
        ctx.drawImage(img, 0, 0, ENDING_PLATE_WIDTH, ENDING_PLATE_HEIGHT);

        if (!reducedMotion) {
          drawEndingAtmosphere(ctx, season, phase);
        }
      }
      if (!reducedMotion) {
        raf = window.requestAnimationFrame(draw);
      }
    };

    const onLoad = () => {
      draw(performance.now());
      if (!reducedMotion) {
        raf = window.requestAnimationFrame(draw);
      }
    };

    if (img.complete && img.naturalWidth > 0) {
      onLoad();
    } else {
      img.addEventListener('load', onLoad, { once: true });
    }

    return () => {
      img.removeEventListener('load', onLoad);
      window.cancelAnimationFrame(raf);
    };
  }, [src, season, reducedMotion]);

  return (
    <div className="pm-arrival__hero">
      <canvas
        ref={canvasRef}
        className="pm-pixel-img pm-arrival__canvas"
        width={ENDING_PLATE_WIDTH}
        height={ENDING_PLATE_HEIGHT}
        role="img"
        aria-label={alt}
      />
      {children}
    </div>
  );
}

function drawEndingAtmosphere(
  ctx: CanvasRenderingContext2D,
  season: EndingSeasonId,
  phase: number,
): void {
  const W = ENDING_PLATE_WIDTH;
  const H = ENDING_PLATE_HEIGHT;
  ctx.save();

  if (season === 'spring_return') {
    for (let i = 0; i < 16; i++) {
      const sx = (i * 193 + 37) % W;
      const sy = (i * 97 + 19) % H;
      const depth = (i % 4) / 3;
      const sway = Math.sin(phase * 0.9 + i * 1.4) * 10;
      const x = Math.round(wrap01((sx + phase * (7 + depth * 8) + sway) / W) * W);
      const y = Math.round(wrap01((sy + phase * (6 + depth * 7)) / H) * H);
      ctx.globalAlpha = 0.35 + depth * 0.35;
      ctx.fillStyle = i % 2 === 0 ? '#f1e3c2' : '#e8b29c';
      ctx.fillRect(x, y, 2, 1);
      ctx.fillRect(x + 1, y + 1, 2, 1);
    }
  } else if (season === 'autumn_clear') {
    const colors = ['#d98a5e', '#d9b26f', '#c2633f'] as const;
    for (let i = 0; i < 14; i++) {
      const sx = (i * 179 + 29) % W;
      const sy = (i * 101 + 13) % H;
      const depth = (i % 4) / 3;
      const sway = Math.sin(phase * 0.85 + i * 1.6) * 12;
      const x = Math.round(wrap01((sx + phase * (10 + depth * 10) + sway) / W) * W);
      const y = Math.round(wrap01((sy + phase * (7 + depth * 8)) / H) * H);
      ctx.globalAlpha = 0.32 + depth * 0.38;
      ctx.fillStyle = colors[i % colors.length]!;
      ctx.fillRect(x, y, 2, 2);
      if (depth > 0.5) ctx.fillRect(x + 2, y + 1, 1, 1);
    }
  } else if (season === 'summer_after_rain') {
    for (let i = 0; i < 18; i++) {
      const sx = (i * 167 + 41) % W;
      const sy = (i * 83 + 23) % H;
      const depth = (i % 3) / 2;
      const x = Math.round(wrap01((sx + Math.sin(phase * 0.5 + i) * 10 + phase * 4) / W) * W);
      const y = Math.round(wrap01((sy - phase * (3 + depth * 3)) / H) * H);
      const glint = 0.35 + 0.65 * ((Math.sin(phase * 1.4 + i * 1.9) + 1) * 0.5);
      ctx.globalAlpha = glint * (0.28 + depth * 0.3);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(x, y, depth > 0.5 ? 2 : 1, 1);
    }
  } else {
    // winter_dawn: delicate drifting snow dust & subtle cold air
    for (let i = 0; i < 24; i++) {
      const sx = (i * 181 + 23) % W;
      const sy = (i * 103 + 17) % H;
      const depth = (i % 4) / 3;
      const sway = Math.sin(phase * 0.75 + i * 1.3) * 8;
      const x = Math.round(wrap01((sx + phase * (4 + depth * 5) + sway) / W) * W);
      const y = Math.round(wrap01((sy + phase * (7 + depth * 10)) / H) * H);
      ctx.globalAlpha = 0.28 + depth * 0.4;
      ctx.fillStyle = i % 2 === 0 ? '#e9e4d8' : '#c9d6d3';
      ctx.fillRect(x, y, depth > 0.65 ? 2 : 1, depth > 0.65 ? 2 : 1);
    }
  }

  ctx.restore();
}
