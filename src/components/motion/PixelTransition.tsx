"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * PIXEL TRANSITION: the one transition between screens (MOTION-SYSTEM.md §4).
 * --------------------------------------------------------------------------
 * A full-window grid of square cells in the canvas colour. On every route
 * change the new screen arrives through it: cells clear in a diagonal sweep
 * (top-left to bottom-right) with a little randomness, in 8 visible steps,
 * over --dur-pixel (300 ms). The cell size, timing and direction are the
 * same everywhere, so every screen change reads as the same gesture.
 *
 * `pixelCover()` runs the reverse first (cells fill in, 240 ms) and resolves
 * when the window is covered: use it before an important jump (entering the
 * game, opening a world) so the old screen dissolves out, not just the new one
 * in. Reduced motion: nothing is drawn.
 */

const CANVAS = "#161816";
const STEPS = 8;
const REVEAL_MS = 300;
const COVER_MS = 240;

type Phase = "idle" | "covering" | "covered" | "revealing";

let api: { cover: () => Promise<void>; reveal: () => void } | null = null;

/** Dissolve the current screen into pixels; resolves once the window is covered. */
export function pixelCover(): Promise<void> {
  return api ? api.cover() : Promise.resolve();
}

/** Run the arrival half on its own (e.g. moving between locations inside Play). */
export function pixelReveal() {
  api?.reveal();
}

const reducedMotion = () =>
  typeof window !== "undefined" && (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduced");

export function PixelTransition() {
  const ref = useRef<HTMLCanvasElement>(null);
  const path = usePathname();
  const first = useRef(true);
  const state = useRef<{ phase: Phase; raf: number; order: Float32Array; cols: number; rows: number; cell: number; safety: number }>({
    phase: "idle",
    raf: 0,
    order: new Float32Array(0),
    cols: 0,
    rows: 0,
    cell: 0,
    safety: 0,
  });

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext("2d")!;
    const s = state.current;

    const setup = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      // About 22 cells across a desktop window, never smaller than 28 px.
      s.cell = Math.max(28, Math.round(Math.max(w, h) / 22));
      s.cols = Math.ceil(w / s.cell);
      s.rows = Math.ceil(h / s.cell);
      canvas.width = s.cols;
      canvas.height = s.rows;
      canvas.style.width = `${s.cols * s.cell}px`;
      canvas.style.height = `${s.rows * s.cell}px`;
      // Each cell's turn: 70% diagonal position, 30% chance, so the sweep has a ragged pixel edge.
      s.order = new Float32Array(s.cols * s.rows);
      for (let y = 0; y < s.rows; y++)
        for (let x = 0; x < s.cols; x++) s.order[y * s.cols + x] = 0.7 * ((x / s.cols + y / s.rows) / 2) + 0.3 * Math.random();
    };

    /** Draw cells whose turn is before (cover) or after (reveal) the current step. */
    const paint = (p: number, covering: boolean) => {
      const step = Math.min(1, Math.ceil(p * STEPS) / STEPS);
      g.clearRect(0, 0, s.cols, s.rows);
      g.fillStyle = CANVAS;
      for (let i = 0; i < s.order.length; i++) {
        const filled = covering ? s.order[i] < step : s.order[i] >= step;
        if (filled) g.fillRect(i % s.cols, Math.floor(i / s.cols), 1, 1);
      }
    };

    const run = (ms: number, covering: boolean, done: () => void) => {
      cancelAnimationFrame(s.raf);
      canvas.style.display = "block";
      const t0 = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / ms);
        paint(p, covering);
        if (p < 1) s.raf = requestAnimationFrame(tick);
        else done();
      };
      s.raf = requestAnimationFrame(tick);
    };

    const reveal = () => {
      if (reducedMotion()) return;
      setup();
      if (s.phase !== "covered") paint(0, false); // start fully covered, then clear
      s.phase = "revealing";
      clearTimeout(s.safety);
      run(REVEAL_MS, false, () => {
        s.phase = "idle";
        canvas.style.display = "none";
      });
    };

    const cover = () =>
      new Promise<void>((resolve) => {
        if (reducedMotion()) return resolve();
        setup();
        s.phase = "covering";
        run(COVER_MS, true, () => {
          s.phase = "covered";
          resolve();
          // If no navigation follows (same page, or it failed), never leave the window covered.
          clearTimeout(s.safety);
          s.safety = window.setTimeout(() => s.phase === "covered" && reveal(), 1400);
        });
      });

    api = { cover, reveal };
    return () => {
      api = null;
      cancelAnimationFrame(s.raf);
      clearTimeout(s.safety);
    };
  }, []);

  // Every route change arrives through the pixels (not the very first page load).
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    api?.reveal();
  }, [path]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      data-pixel-transition
      className="pointer-events-none fixed left-0 top-0 z-[200]"
      style={{ display: "none", imageRendering: "pixelated" }}
    />
  );
}
