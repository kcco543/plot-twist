"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, type CSSProperties } from "react";
import { CLIPS, analyzeSprite, makeFrame, type Clip, type ClipId, type FaceMap, type FrameEdit, type Pixels } from "@/lib/sprites/frames";

/**
 * LIVE SPRITE — a character sprite that breathes, blinks and acts.
 * --------------------------------------------------------------------------
 * Draws a 32×32 sprite into a 32×32 canvas and swaps in pixel-edited frames
 * (lib/sprites/frames.ts) for clips such as "wave", "blush" or "turn". The
 * canvas is scaled up with nearest-neighbour by CSS, so every frame stays on
 * the art's pixel grid. A jump lifts the sprite by whole art pixels.
 *
 *   const ref = useRef<LiveSpriteHandle>(null);
 *   <LiveSprite ref={ref} src={art.sprite.src} hold={["lookLeft"]} />
 *   ref.current?.play("wave");
 *
 * `hold` edits stay on every frame (looking toward someone, a blush while
 * embarrassed). `loop` repeats a clip (talking, walking). With reduced motion
 * the idle breathing and jump heights are skipped; blinks and faces stay.
 */
export type LiveSpriteHandle = { play: (clip: ClipId | Clip) => Promise<void> };

type Loaded = { px: Pixels; face: FaceMap };
const loaded = new Map<string, Promise<Loaded | null>>();

function load(src: string): Promise<Loaded | null> {
  let p = loaded.get(src);
  if (!p) {
    p = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = 32;
          c.height = 32;
          const ctx = c.getContext("2d", { willReadFrequently: true });
          if (!ctx) return resolve(null);
          ctx.imageSmoothingEnabled = false;
          // Sprites are 32×32; anything else is fitted (nearest-neighbour) so frames stay on one grid.
          ctx.drawImage(img, 0, 0, 32, 32);
          const data = ctx.getImageData(0, 0, 32, 32).data;
          const px = { w: 32, h: 32, data };
          resolve({ px, face: analyzeSprite(px) });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
    // Keep the cache small: custom sprites are data URLs that can change often.
    if (loaded.size > 64) loaded.delete(loaded.keys().next().value!);
    loaded.set(src, p);
  }
  return p;
}

const frameCache = new WeakMap<Loaded, Map<string, ImageData>>();
function frameOf(l: Loaded, edits: FrameEdit[]): ImageData {
  let m = frameCache.get(l);
  if (!m) frameCache.set(l, (m = new Map()));
  const k = [...edits].sort().join("+");
  let f = m.get(k);
  if (!f) {
    const out = edits.length ? makeFrame(l.px, l.face, edits) : l.px;
    f = new ImageData(new Uint8ClampedArray(out.data), 32, 32);
    m.set(k, f);
  }
  return f;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const LiveSprite = forwardRef<
  LiveSpriteHandle,
  {
    src: string;
    className?: string;
    style?: CSSProperties;
    /** 1 = as drawn, -1 = mirrored. */
    facing?: 1 | -1;
    hold?: FrameEdit[];
    /** A clip to repeat while set: "talk" while speaking, "walk" while walking. */
    loop?: ClipId | null;
    idle?: boolean;
    reducedMotion?: boolean;
    /** Random blink spacing (ms); shy characters blink more. */
    blinkEvery?: [number, number];
    label?: string;
  }
>(function LiveSprite({ src, className = "", style, facing = 1, hold = [], loop = null, idle = true, reducedMotion = false, blinkEvery = [2400, 5600], label }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const data = useRef<Loaded | null>(null);
  const busy = useRef(false);
  const runId = useRef(0);
  const holdRef = useRef(hold);
  holdRef.current = hold;
  const opts = useRef({ loop, idle, reducedMotion, facing });
  opts.current = { loop, idle, reducedMotion, facing };

  const draw = useCallback((edits: FrameEdit[], dy = 0, flip = false) => {
    const c = canvas.current;
    const l = data.current;
    if (!c || !l) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.putImageData(frameOf(l, [...new Set([...holdRef.current, ...edits])]), 0, 0);
    const lift = opts.current.reducedMotion ? 0 : dy;
    const mirrored = (opts.current.facing < 0) !== flip;
    c.style.transform = `translateY(${(-lift / 32) * 100}%)${mirrored ? " scaleX(-1)" : ""}`;
  }, []);

  const play = useCallback(
    async (clip: ClipId | Clip) => {
      const steps = typeof clip === "string" ? CLIPS[clip] : clip;
      const id = ++runId.current;
      busy.current = true;
      for (const s of steps) {
        if (runId.current !== id) return;
        draw(s.edits, s.dy, s.flip);
        await wait(s.ms);
      }
      if (runId.current === id) {
        busy.current = false;
        draw([]);
      }
    },
    [draw],
  );
  useImperativeHandle(ref, () => ({ play }), [play]);

  // Load (or reload) the sprite.
  useEffect(() => {
    let alive = true;
    data.current = null;
    load(src).then((l) => {
      if (!alive || !l) return;
      data.current = l;
      draw([]);
    });
    return () => {
      alive = false;
    };
  }, [src, draw]);

  // Redraw when held edits or facing change (looking toward someone).
  const holdKey = hold.join("+");
  useEffect(() => {
    if (!busy.current) draw([]);
  }, [holdKey, facing, draw]);

  // Idle life: breathing, blinking, and the talk loop while speaking.
  const [blinkMin, blinkMax] = blinkEvery;
  useEffect(() => {
    let alive = true;
    const gap = () => blinkMin + Math.random() * (blinkMax - blinkMin);
    let nextBlink = performance.now() + gap();
    let phase = 0;
    const tick = async () => {
      while (alive) {
        const o = opts.current;
        if (busy.current) {
          await wait(120);
          continue;
        }
        if (o.loop && !(o.reducedMotion && o.loop === "walk")) {
          await play(o.loop);
          continue;
        }
        const now = performance.now();
        if (now >= nextBlink) {
          nextBlink = now + gap();
          await play("blink");
          continue;
        }
        if (o.idle && !o.reducedMotion) {
          const step = CLIPS.idle[phase++ % CLIPS.idle.length];
          draw(step.edits);
          await wait(step.ms);
        } else {
          await wait(250);
        }
      }
    };
    tick();
    return () => {
      alive = false;
    };
  }, [play, draw, blinkMin, blinkMax]);

  return <canvas ref={canvas} width={32} height={32} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`pixelated block ${className}`} style={style} />;
});
