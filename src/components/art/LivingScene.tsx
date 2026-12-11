"use client";

import { useEffect, useRef } from "react";
import { characterArt } from "@/assets/manifest";

/**
 * LIVING SCENE: the illustration that carries the Living Pixels identity.
 * --------------------------------------------------------------------------
 * An original dusk landscape (sky, far hills, a hillside village, a lake,
 * the cast standing on the near bank), drawn in code at a fixed pixel
 * density: the scene is always 180 art-pixels tall (220 on portrait screens)
 * and scaled up by whole browser pixels with nearest-neighbour, so every
 * pixel (sky, houses, characters) is the same size. Same seed, same scene.
 *
 * Only a few things move at once (MOTION-SYSTEM.md §3): clouds drift, a
 * couple of windows flicker, the lake shimmers, fireflies wander and the
 * cast breathes. Fireflies shy away from the pointer and the cast turns to
 * look at it. Motion runs at 12 fps (stepped, like sprite animation), pauses
 * when the scene is off-screen or the tab is hidden, and draws a single still
 * frame under prefers-reduced-motion.
 *
 * Used full-bleed on the title screen and as a short strip in loading and
 * empty states (`variant="strip"`), so they belong to the same world.
 */

type Variant = "cover" | "strip";

// ---- Palettes. "day" (warm afternoon) is the Bright Adventure default; "dusk" is kept for night moments. ----
type Palette = {
  SKY: string[]; STARS: boolean; STAR: string; STAR_DIM: string;
  MOON: string; MOON_SHADE: string; MOON_HALO: string; CLOUD: string[];
  FAR: string; FAR_HI: string; MID: string; MID_HI: string; TREE: string;
  ROOF: string[]; WALL: string[]; WINDOW: string; WINDOW_DIM: string;
  NEAR: string; NEAR_HI: string; GRASS: string;
  WATER: string[]; GLINT: string; SHIMMER: string;
  FIREFLY: string; FIREFLY_DIM: string;
  POST: string; LAMP: string; LAMP_DIM: string; GLOW: string; // GLOW: "r,g,b"
  REEDS: string[]; SHADOW: string;
};
const PALETTES: Record<"day" | "dusk", Palette> = {
  day: {
    SKY: ["#5f9fae", "#66a6b3", "#6fadb8", "#79b4bb", "#86bbbd", "#94c1bd", "#a4c7bb", "#b6ccb5", "#c8d0aa", "#d9d29e", "#e8d290", "#f2cd7c"],
    STARS: false, STAR: "#fff6dc", STAR_DIM: "#fff6dc",
    MOON: "#fff3c8", MOON_SHADE: "#f7df91", MOON_HALO: "#f5e7ad",
    CLOUD: ["#f4ead1", "#fffaee"],
    FAR: "#7ea79b", FAR_HI: "#93b8a7", MID: "#6c9154", MID_HI: "#86a862", TREE: "#4d7444",
    ROOF: ["#c8613f", "#3f7f84", "#b5553a"], WALL: ["#f3e3be", "#e8d2a4", "#f7eaca"],
    WINDOW: "#3f6466", WINDOW_DIM: "#5d8582",
    NEAR: "#5d7f3d", NEAR_HI: "#6e9246", GRASS: "#a2b85d",
    WATER: ["#55a0a6", "#4a939b", "#40858f"], GLINT: "#e6f2dc", SHIMMER: "#cde7de",
    FIREFLY: "#fff3c4", FIREFLY_DIM: "#f1cb4b",
    POST: "#33494a", LAMP: "#f1cb4b", LAMP_DIM: "#d9a93a", GLOW: "241,203,75",
    REEDS: ["#5b7f3e", "#4c6c35"], SHADOW: "rgba(39,60,61,0.28)",
  },
  dusk: {
    SKY: ["#121822", "#151c27", "#19212d", "#1d2633", "#222c39", "#29323e", "#313843", "#3b3f47", "#4a4a4c", "#5d5650", "#756654", "#8d7558"],
    STARS: true, STAR: "#c9cfc0", STAR_DIM: "#5a6068",
    MOON: "#e6e2d3", MOON_SHADE: "#c7c2b2", MOON_HALO: "#3a4049",
    CLOUD: ["#2a323d", "#333b45"],
    FAR: "#232b33", FAR_HI: "#2a323a", MID: "#1d2520", MID_HI: "#24302a", TREE: "#1a221d",
    ROOF: ["#3a2f2c", "#2f3436", "#40332b"], WALL: ["#2b2a28", "#262a2a", "#2f2b26"],
    WINDOW: "#d9a66b", WINDOW_DIM: "#7b6142",
    NEAR: "#151b17", NEAR_HI: "#1b2420", GRASS: "#2c3a2f",
    WATER: ["#1a2230", "#1f2836", "#27303c"], GLINT: "#59606a", SHIMMER: "#3b4552",
    FIREFLY: "#d8e2a8", FIREFLY_DIM: "#8a9468",
    POST: "#2b2f2c", LAMP: "#d9a66b", LAMP_DIM: "#7b6142", GLOW: "217,166,107",
    REEDS: ["#1f2a22", "#18201b"], SHADOW: "rgba(0,0,0,0.35)",
  },
};

/** Deterministic PRNG (mulberry32): the scene is identical on every load. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A smooth 1-D ridge made of a few sine waves, for hill silhouettes. */
const ridge = (x: number, w: number, seed: number, amp: number) =>
  Math.sin((x / w) * Math.PI * 2 * 1.3 + seed) * amp * 0.55 + Math.sin((x / w) * Math.PI * 2 * 3.1 + seed * 2.3) * amp * 0.3 + Math.sin((x / w) * Math.PI * 2 * 7.7 + seed * 0.7) * amp * 0.15;

type Layout = { W: number; H: number; horizon: number; shore: number; ground: number };

/**
 * One art pixel is always a whole number of screen pixels (2× on phones, 3× on
 * laptops, 4× on large screens), so edges stay crisp and every sprite keeps
 * the same pixel size as the land around it.
 */
function scaleFor(cssH: number, variant: Variant, sky = true) {
  if (variant === "strip") return Math.max(2, Math.round(cssH / 100));
  if (!sky) return Math.max(2, Math.min(5, Math.round(cssH / 135))); // landscape band: ~135 art pixels tall
  return Math.max(2, Math.min(6, Math.round(cssH / 300)));
}

function layoutFor(cssW: number, cssH: number, variant: Variant, sky = true): Layout {
  const s = scaleFor(cssH, variant, sky);
  const H = Math.ceil(cssH / s);
  const W = Math.ceil(cssW / s);
  const aspect = cssW / Math.max(1, cssH);
  // Portrait covers keep the land lower so the title has sky to sit in.
  // Without a sky the scene is a landscape band: hills start near its top edge, the bank sits low.
  const horizon = Math.round(H * (!sky ? 0.4 : variant === "strip" ? 0.5 : aspect < 0.8 ? 0.62 : 0.56));
  const shore = Math.round(H * (!sky ? 0.8 : variant === "strip" ? 0.8 : aspect < 0.8 ? 0.8 : 0.8));
  return { W, H, horizon, shore, ground: H };
}

/** Paints everything that never moves into an offscreen canvas, once. */
function paintStatic(L: Layout, P: Palette, sky: boolean) {
  const c = document.createElement("canvas");
  c.width = L.W;
  c.height = L.H;
  const g = c.getContext("2d")!;
  const r = rng(7);
  const k = L.H / 180; // hills keep their shape at every scene height
  const px = (x: number, y: number, col: string, w = 1, h = 1) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };

  // Sky: stepped bands with a checker dither on every boundary (no smooth gradients).
  const skyH = L.shore;
  const band = skyH / P.SKY.length;
  // sky=false: the page's own colour field is the sky, and the hills' silhouette becomes the section boundary.
  if (sky) for (let y = 0; y < skyH; y++) {
    const i = Math.min(P.SKY.length - 1, Math.floor(y / band));
    const edge = y - i * band > band - 2 && i < P.SKY.length - 1;
    for (let x = 0; x < L.W; x++) px(x, y, edge && (x + y) % 2 === 0 ? P.SKY[i + 1] : P.SKY[i]);
  }
  // Moon, low and to the right, with a one-pixel halo ring.
  const mx = Math.round(L.W * 0.78);
  const my = Math.round(L.horizon * 0.3);
  for (let y = -6; y <= 6; y++)
    for (let x = -6; x <= 6; x++) {
      const d = Math.hypot(x, y);
      if (d <= 4.6) px(mx + x, my + y, d > 3.6 && x + y > 2 ? P.MOON_SHADE : P.MOON);
      else if (d <= 6.2 && (x + y) % 2 === 0) px(mx + x, my + y, P.MOON_HALO);
    }

  // Far hills (two ridges).
  for (let x = 0; x < L.W; x++) {
    const top = Math.round(L.horizon - Math.round(16 * k) - ridge(x, L.W, 1.7, 14 * k));
    for (let y = top; y < L.shore; y++) px(x, y, y === top ? P.FAR_HI : P.FAR);
  }
  for (let x = 0; x < L.W; x++) {
    const top = Math.round(L.horizon - 4 - ridge(x + 40, L.W, 4.1, 8 * k));
    for (let y = top; y < L.shore; y++) px(x, y, y === top ? P.MID_HI : P.MID);
  }

  // Hillside village: a handful of houses on the mid ridge, left of centre.
  const houses = Math.max(3, Math.round(L.W / 70));
  const start = Math.round(L.W * 0.12);
  const span = Math.round(L.W * 0.42);
  for (let i = 0; i < houses; i++) {
    const hx = start + Math.round((span / houses) * i + r() * 6);
    const base = Math.round(L.horizon - 4 - ridge(hx + 40, L.W, 4.1, 8 * k)) + 1;
    const w = 7 + Math.round(r() * 4);
    const h = 5 + Math.round(r() * 3);
    const wall = P.WALL[i % P.WALL.length];
    px(hx, base - h, wall, w, h);
    // Stepped roof
    for (let s = 0; s <= Math.ceil(w / 2); s++) px(hx - 1 + s, base - h - 1 - Math.min(s, w - s), P.ROOF[i % P.ROOF.length], Math.max(1, w + 2 - s * 2), 1);
    for (let s = 0; s < 3; s++) px(hx - 1 + s, base - h - 1 - s, P.ROOF[i % P.ROOF.length], w + 2 - s * 2, 1);
    if (i % 2 === 0) px(hx + w - 2, base - h - 5, wall, 1, 3); // chimney
  }

  // A lone tree line on the right shoulder of the hill.
  for (let i = 0; i < 9; i++) {
    const tx = Math.round(L.W * 0.6 + i * (L.W * 0.035) + r() * 3);
    const tb = Math.round(L.horizon - 4 - ridge(tx + 40, L.W, 4.1, 8 * k)) + 1;
    const th = 5 + Math.round(r() * 5);
    for (let y = 0; y < th; y++) px(tx - Math.floor((y / th) * 2.5), tb - y, y % 3 === 0 ? P.MID_HI : P.TREE, 1 + Math.floor((y / th) * 5), 1);
  }

  // Lake between the hills and the near bank: sky colours, darker.
  for (let y = L.horizon + 3; y < L.shore; y++)
    for (let x = 0; x < L.W; x++) {
      const t = (y - L.horizon) / (L.shore - L.horizon);
      const lake = Math.round(L.horizon + 2 + ridge(x, L.W, 9.2, 2));
      if (y >= lake) px(x, y, P.WATER[Math.min(2, Math.floor(t * 3))]);
    }
  // Moon's reflection column
  for (let y = L.horizon + 5; y < L.shore - 2; y += 2) px(mx - 1 + ((y >> 1) % 3), y, P.GLINT, 2 + ((y >> 2) % 2), 1);

  // Near bank, where the cast stands.
  for (let x = 0; x < L.W; x++) {
    const top = Math.round(L.shore - 2 - ridge(x + 13, L.W, 2.2, 2.5));
    for (let y = top; y < L.H; y++) px(x, y, y === top ? P.GRASS : y < top + 3 ? P.NEAR_HI : P.NEAR);
  }
  // Grass tufts and pebbles on the bank (static detail; motion stays rare).
  for (let i = 0; i < L.W / 3; i++) {
    const x = Math.floor(r() * L.W);
    const top = Math.round(L.shore - 2 - ridge(x + 13, L.W, 2.2, 2.5));
    px(x, top - 1, P.GRASS);
    if (r() > 0.6) px(x + 1, top - 2, P.GRASS);
  }
  return c;
}

type Window = { x: number; y: number; phase: number };
type Firefly = { x: number; y: number; ax: number; ay: number; sp: number; ph: number };

export function LivingScene({
  variant = "cover",
  className = "",
  cast = 4,
  actors,
  time = "day",
  sky = true,
}: {
  /** false: leave the sky transparent so the scene stands on the page's colour field. */
  sky?: boolean;
  variant?: Variant;
  /** "day": the warm Bright Adventure afternoon (default). "dusk": night, for nocturnal moments. */
  time?: "day" | "dusk";
  className?: string;
  cast?: number;
  /** Sprite images to stand on the bank instead of the default cast (Character Studio). They hop once when they arrive. */
  actors?: string[];
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const actorKey = actors?.join("|") ?? "";

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const g = canvas.getContext("2d")!;
    const P = PALETTES[time];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduced";

    let L: Layout = layoutFor(300, 300, variant, sky);
    let still: HTMLCanvasElement | null = null;
    let windows: Window[] = [];
    let flies: Firefly[] = [];
    let stars: { x: number; y: number; tw: number }[] = [];
    const pointer = { x: -1, y: -1 };

    // The cast: the game's own sprites, drawn into the scene at 1 art-pixel = 1 sprite pixel.
    const srcs = actorKey ? actorKey.split("|") : characterArt.slice(0, 6).map((a) => a.sprite.src);
    const sprites = srcs.map((src) => {
      const im = new Image();
      im.src = src;
      return im;
    });

    const build = () => {
      const box = canvas.parentElement!.getBoundingClientRect();
      L = layoutFor(box.width, box.height, variant, sky);
      const s = scaleFor(box.height, variant, sky);
      canvas.width = L.W;
      canvas.height = L.H;
      // Whole-pixel scale; the last partial art-pixel is cropped by the parent.
      canvas.style.width = `${L.W * s}px`;
      canvas.style.height = `${L.H * s}px`;
      still = paintStatic(L, P, sky);
      const r = rng(11);
      stars = Array.from({ length: Math.round(L.W / 6) }, () => ({ x: Math.floor(r() * L.W), y: Math.floor(r() * L.horizon * 0.62), tw: r() }));
      // Lit windows: found by sampling house walls from the static layer.
      const sg = still.getContext("2d")!;
      windows = [];
      for (let x = 2; x < L.W * 0.6; x += 3) {
        for (let y = Math.round(L.horizon * 0.6); y < L.horizon; y++) {
          const [rr, gg, bb] = sg.getImageData(x, y, 1, 1).data;
          const hex = `#${[rr, gg, bb].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
          if (P.WALL.includes(hex) && r() > 0.55) {
            windows.push({ x, y: y + 1, phase: r() });
            break;
          }
        }
      }
      flies = Array.from({ length: variant === "strip" ? 4 : 9 }, () => ({
        x: r() * L.W,
        y: L.horizon + r() * (L.shore - L.horizon),
        ax: r() * L.W,
        ay: L.horizon - 6 + r() * (L.shore - L.horizon + 4),
        sp: 0.2 + r() * 0.35,
        ph: r() * 6.28,
      }));
    };

    const castSpots = () => {
      if (actorKey) {
        // Chosen actors stand together, centred a little left of the lamp.
        const n = sprites.length;
        return sprites.map((_, i) => ({ x: Math.round(L.W * 0.5 + (i - (n - 1) / 2) * 22), sprite: i }));
      }
      const n = Math.min(cast, L.W < 240 ? 3 : L.W < 360 ? 4 : 5);
      // Wide screens keep the cast to the right of the title; narrow ones spread them along the bank.
      const order = L.W < 360 ? [0.18, 0.5, 0.8, 0.66] : [0.56, 0.7, 0.8, 0.9, 0.63];
      return order.slice(0, n).map((f, i) => ({ x: Math.round(L.W * f), sprite: [0, 4, 2, 1, 5, 3][i] }));
    };

    let frame = 0;
    const draw = () => {
      if (!still) return;
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, L.W, L.H);
      g.drawImage(still, 0, 0);
      const t = frame / 12; // seconds at 12 fps

      // Stars: a few twinkle (one-frame dim) at a time.
      if (P.STARS) for (const s of stars) {
        const on = reduce || Math.sin(t * 0.9 + s.tw * 40) > -0.85;
        g.fillStyle = on ? P.STAR : P.STAR_DIM;
        g.fillRect(s.x, s.y, 1, 1);
      }

      // Clouds: two soft pixel clouds drifting left to right (about a minute to cross).
      for (let i = 0; i < 2; i++) {
        const w = Math.round(L.W * (0.16 + i * 0.07));
        const x = Math.round((((reduce ? 0.3 : t / (60 + i * 25)) + i * 0.55) % 1.3) * (L.W + w)) - w;
        const y = Math.round(L.horizon * (0.2 + i * 0.2));
        const rows = [
          [0.3, 0.5],
          [0.15, 0.75],
          [0.05, 0.95],
          [0, 1],
          [0.08, 0.9],
        ];
        rows.forEach(([a, b], ry) => {
          g.fillStyle = ry < 2 ? P.CLOUD[1] : P.CLOUD[0];
          g.fillRect(x + Math.round(w * a), y + ry, Math.round(w * (b - a)), 1);
        });
      }

      // Windows: warm, and now and then one flickers.
      for (const w of windows) {
        const flick = !reduce && Math.sin(t * 2.1 + w.phase * 60) > 0.97;
        g.fillStyle = flick ? P.WINDOW_DIM : P.WINDOW;
        g.fillRect(w.x, w.y, 1, 1);
      }

      // Lake shimmer: short highlight dashes slide slowly along the water.
      g.fillStyle = P.SHIMMER;
      for (let i = 0; i < Math.round(L.W / 18); i++) {
        const y = L.horizon + 5 + ((i * 7) % Math.max(4, L.shore - L.horizon - 7));
        const x = Math.round(((i * 37 + (reduce ? 0 : t * (3 + (i % 3)))) % (L.W + 8)) - 4);
        g.fillRect(x, y, 3 + (i % 3), 1);
      }

      // The cast on the near bank: idle breathing (1 px, stepped) and they look toward the pointer.
      for (const [i, s] of castSpots().entries()) {
        const im = sprites[s.sprite];
        if (!im.complete || !im.naturalWidth) continue;
        const top = Math.round(L.shore - 2 - ridge(s.x + 13, L.W, 2.2, 2.5));
        // Arrival hop (actors only): up 2 px, then 1, then down, in stepped frames.
        const hop = actorKey && !reduce ? ([2, 3, 3, 2, 1][frame] ?? 0) : 0;
        const breathe = hop || (!reduce && Math.floor(t + i * 0.7) % 4 === 0 && (frame + i * 3) % 12 < 5 ? 1 : 0);
        const faceLeft = pointer.x >= 0 ? pointer.x < s.x : i % 2 === 1;
        // Soft shadow
        g.fillStyle = P.SHADOW;
        g.fillRect(s.x - 7, top + 1, 14, 1);
        g.save();
        if (faceLeft) {
          g.translate(s.x * 2, 0);
          g.scale(-1, 1);
        }
        const w = im.naturalWidth <= 64 ? im.naturalWidth : 32;
        const h = im.naturalWidth <= 64 ? im.naturalHeight : Math.round((32 * im.naturalHeight) / im.naturalWidth);
        g.drawImage(im, s.x - Math.round(w / 2), top - h + 2 - breathe, w, h);
        g.restore();
      }

      // A lamp post among the cast: its light breathes and, rarely, stutters.
      {
        const lx = Math.round(L.W * (actorKey ? 0.7 : L.W < 360 ? 0.92 : 0.75));
        const top = Math.round(L.shore - 2 - ridge(lx + 13, L.W, 2.2, 2.5));
        g.fillStyle = P.POST;
        g.fillRect(lx, top - 22, 1, 22);
        g.fillRect(lx - 1, top - 23, 3, 1);
        const stutter = !reduce && Math.sin(t * 1.7) > 0.985;
        const glow = stutter ? 0 : reduce ? 1 : 0.75 + 0.25 * Math.sin(t * 0.8);
        g.fillStyle = stutter ? P.LAMP_DIM : P.LAMP;
        g.fillRect(lx - 1, top - 26, 3, 3);
        // Dithered halo, two rings, alpha follows the breathing
        g.fillStyle = `rgba(${P.GLOW},${0.16 * glow})`;
        for (let y = -6; y <= 6; y++)
          for (let x = -6; x <= 6; x++) {
            const d = Math.hypot(x, y);
            if (d > 2 && d < 6.5 && (x + y) % 2 === 0) g.fillRect(lx + x, top - 25 + y, 1, 1);
          }
        // Light pooled on the ground
        g.fillStyle = `rgba(${P.GLOW},${0.1 * glow})`;
        g.fillRect(lx - 6, top, 13, 1);
      }

      // Foreground reeds at the bottom edge: they lean with a slow gust every few seconds.
      {
        const gust = reduce ? 0 : Math.sin(t * 0.55) > 0.6 ? 1 : 0;
        const rr = rng(23);
        for (let i = 0; i < L.W / 5; i++) {
          const x = Math.floor(rr() * L.W);
          const h = 3 + Math.floor(rr() * 7);
          const lean = gust && rr() > 0.3 ? 1 : 0;
          g.fillStyle = rr() > 0.5 ? P.REEDS[0] : P.REEDS[1];
          for (let y = 0; y < h; y++) g.fillRect(x + (y > h * 0.55 ? lean : 0), L.H - 1 - y, 1, 1);
        }
      }

      // Fireflies: slow wandering points; they drift away from the pointer.
      for (const f of flies) {
        if (!reduce) {
          f.ph += 0.06 * f.sp;
          let tx = f.ax + Math.sin(f.ph) * 18;
          let ty = f.ay + Math.cos(f.ph * 1.3) * 6;
          if (pointer.x >= 0) {
            const dx = f.x - pointer.x;
            const dy = f.y - pointer.y;
            const d = Math.hypot(dx, dy);
            if (d < 26) {
              tx += (dx / (d || 1)) * 24;
              ty += (dy / (d || 1)) * 12;
            }
          }
          f.x += (tx - f.x) * 0.05;
          f.y += (ty - f.y) * 0.05;
        }
        const lit = reduce || Math.sin(f.ph * 3) > -0.2;
        g.fillStyle = lit ? P.FIREFLY : P.FIREFLY_DIM;
        g.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
      }
    };

    build();
    let raf = 0;
    let last = 0;
    let visible = true;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      if (now - last < 1000 / 12) return; // 12 fps: stepped, like the sprites
      last = now;
      frame++;
      draw();
    };
    const imgsReady = Promise.all(sprites.map((im) => (im.complete ? Promise.resolve() : new Promise((res) => (im.onload = im.onerror = res)))));
    imgsReady.then(draw);
    draw();
    if (!reduce) raf = requestAnimationFrame(loop);

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    const ro = new ResizeObserver(() => {
      build();
      draw();
    });
    ro.observe(canvas.parentElement!);
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (e.clientY < rect.top || e.clientY > rect.bottom) return void (pointer.x = -1);
      pointer.x = ((e.clientX - rect.left) / rect.width) * L.W;
      pointer.y = ((e.clientY - rect.top) / rect.height) * L.H;
    };
    const onLeave = () => (pointer.x = -1);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [variant, cast, actorKey, time, sky]);

  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`}>
      <canvas ref={ref} aria-hidden className="pixelated absolute bottom-0 left-0 block" style={{ imageRendering: "pixelated" }} />
    </div>
  );
}
