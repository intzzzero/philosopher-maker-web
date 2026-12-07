import { useEffect, useRef, type MutableRefObject, type ReactNode } from 'react';
import { renderPixelAtmosphere } from '../../diorama/atmosphere';
import type { DioramaClockState } from '../../diorama/types';

export const PLATE_WIDTH = 480;
export const PLATE_HEIGHT = 288;

const plateCache = new Map<string, HTMLImageElement>();

function loadPlate(src: string): HTMLImageElement {
  let img = plateCache.get(src);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = src;
    plateCache.set(src, img);
  }
  return img;
}

interface PixelStageProps {
  readonly plateSrc: string;
  readonly plateAlt: string;
  readonly clockRef: MutableRefObject<DioramaClockState>;
  readonly stormy: boolean;
  readonly leaping: boolean;
  readonly onClick?: () => void;
  readonly children?: ReactNode;
}

/**
 * The default game view: a HOPPER_40 pixel plate drawn at native 480×288 on a canvas that CSS scales
 * with `image-rendering: pixelated`. The atmosphere is drawn into the same low-res buffer, so day/night
 * and season particles stay whole pixels. Dialogue/choice windows are passed in as overlay children.
 */
export function PixelStage({ plateSrc, plateAlt, clockRef, stormy, leaping, onClick, children }: PixelStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ plateSrc, stormy, previous: null as HTMLImageElement | null, swapAt: 0 });

  useEffect(() => {
    const state = stateRef.current;
    if (state.plateSrc !== plateSrc) {
      state.previous = loadPlate(state.plateSrc);
      state.swapAt = performance.now();
      state.plateSrc = plateSrc;
    }
    state.stormy = stormy;
    loadPlate(plateSrc);
  }, [plateSrc, stormy]);

  useEffect(() => {
    let raf = 0;
    const draw = (now: number) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx && !document.hidden) {
        const state = stateRef.current;
        const plate = loadPlate(state.plateSrc);
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, PLATE_WIDTH, PLATE_HEIGHT);
        if (plate.complete && plate.naturalWidth > 0) {
          ctx.drawImage(plate, 0, 0, PLATE_WIDTH, PLATE_HEIGHT);
        } else {
          ctx.fillStyle = '#1F2A3A';
          ctx.fillRect(0, 0, PLATE_WIDTH, PLATE_HEIGHT);
        }
        // Stepped dissolve between plates: 4 discrete opacity steps over 480ms (no smooth crossfade).
        const prev = state.previous;
        const elapsed = now - state.swapAt;
        if (prev && prev.complete && elapsed < 480 && !clockRef.current.reducedMotion) {
          ctx.globalAlpha = 1 - Math.floor(elapsed / 120) / 4;
          ctx.drawImage(prev, 0, 0, PLATE_WIDTH, PLATE_HEIGHT);
          ctx.globalAlpha = 1;
        }
        renderPixelAtmosphere(ctx, PLATE_WIDTH, PLATE_HEIGHT, clockRef.current, state.stormy);
      }
      raf = window.requestAnimationFrame(draw);
    };
    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [clockRef]);

  return (
    <div className={`pm-pixel-stage${leaping ? ' pm-pixel-stage--leaping' : ''}`} onClick={onClick}>
      <canvas
        ref={canvasRef}
        className="pm-pixel-stage__canvas"
        width={PLATE_WIDTH}
        height={PLATE_HEIGHT}
        role="img"
        aria-label={plateAlt}
      />
      {children}
    </div>
  );
}
