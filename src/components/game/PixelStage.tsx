import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { renderPixelAtmosphere } from '../../diorama/atmosphere';
import type { DioramaClockState } from '../../diorama/types';
import type { LocationId } from '../../engine/types';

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
  readonly locationId: LocationId;
  readonly plateSrc: string;
  readonly plateAlt: string;
  readonly clockRef: RefObject<DioramaClockState>;
  readonly stormy: boolean;
  readonly leaping: boolean;
  readonly onClick?: () => void;
  readonly children?: ReactNode;
}

interface ScenePlate {
  readonly locationId: LocationId;
  readonly image: HTMLImageElement;
  readonly stormy: boolean;
}

function drawScene(ctx: CanvasRenderingContext2D, plate: ScenePlate, clock: DioramaClockState): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, PLATE_WIDTH, PLATE_HEIGHT);
  ctx.drawImage(plate.image, 0, 0, PLATE_WIDTH, PLATE_HEIGHT);
  renderPixelAtmosphere(ctx, PLATE_WIDTH, PLATE_HEIGHT, clock, plate.locationId, plate.stormy);
}

/**
 * The default game view: a HOPPER_40 pixel plate drawn at native 480×288 on a canvas that CSS scales
 * with `image-rendering: pixelated`. The atmosphere is drawn into the same low-res buffer, so day/night
 * and season particles stay whole pixels. Dialogue/choice windows are passed in as overlay children.
 */
export function PixelStage({ locationId, plateSrc, plateAlt, clockRef, stormy, leaping, onClick, children }: PixelStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef({ locationId, plateSrc, stormy });

  useEffect(() => {
    targetRef.current = { locationId, plateSrc, stormy };
  }, [locationId, plateSrc, stormy]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const previousCanvas = document.createElement('canvas');
    previousCanvas.width = PLATE_WIDTH;
    previousCanvas.height = PLATE_HEIGHT;
    const previousCtx = previousCanvas.getContext('2d');
    let current: ScenePlate | undefined;
    let previous: ScenePlate | undefined;
    let swapAt = 0;
    let raf = 0;
    const draw = (now: number) => {
      if (!document.hidden) {
        const target = targetRef.current;
        const image = loadPlate(target.plateSrc);
        const clock = clockRef.current;
        if (
          image.complete && image.naturalWidth > 0 &&
          (image !== current?.image || target.locationId !== current.locationId || target.stormy !== current.stormy)
        ) {
          previous = current;
          current = { image, locationId: target.locationId, stormy: target.stormy };
          swapAt = now;
        }
        if (current) {
          drawScene(ctx, current, clock);
        } else {
          ctx.fillStyle = '#1F2A3A';
          ctx.fillRect(0, 0, PLATE_WIDTH, PLATE_HEIGHT);
        }
        const elapsed = now - swapAt;
        if (previous && previousCtx && elapsed < 480 && !clock.reducedMotion) {
          drawScene(previousCtx, previous, clock);
          ctx.globalAlpha = 1 - elapsed / 480;
          ctx.drawImage(previousCanvas, 0, 0);
          ctx.globalAlpha = 1;
        }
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
