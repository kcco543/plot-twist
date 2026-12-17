/**
 * SPRITE FRAMES — expressive animation frames derived from ONE 32×32 sprite.
 * --------------------------------------------------------------------------
 * Every character in PLOT TWIST! has a single front-facing sprite (built-in,
 * uploaded, generated or made in the avatar designer). Instead of shrinking,
 * stretching or rotating that picture with CSS, this module edits its pixels
 * to make real pixel-art frames: closed eyes, a blush, an open mouth, a raised
 * hand, a head that dips one pixel while breathing, the back of the head…
 *
 * 1. `analyzeSprite` finds the face: skin colour, the two eyes, the mouth,
 *    the cheeks, the hair and outline colours and where the neck and legs are.
 * 2. `makeFrame` applies a list of edits ("blink", "blush", "waveA", …) to a
 *    copy of the pixels. Every edit is whole pixels on the 32×32 grid, so the
 *    result is as crisp as the original art.
 *
 * Pure functions on RGBA arrays (no DOM), so they run in tests. When a
 * custom sprite has no recognisable face, `analyzeSprite` returns a face-less
 * map and only body edits (breathe, crouch, wave) are applied.
 */

export type Pixels = { w: number; h: number; data: Uint8ClampedArray };
type RGB = [number, number, number];
type Box = { x0: number; y0: number; x1: number; y1: number };

export type FaceMap = {
  outline: RGB;
  skin: RGB | null;
  hair: RGB | null;
  cloth: RGB | null;
  eyes: { left: Box; right: Box; dark: RGB } | null;
  mouth: Box | null;
  /** Last row of the head (chin); rows above it move when breathing. */
  neckY: number;
  /** First row of the legs; rows above it dip when crouching. */
  legY: number;
  /** Opaque bounds of the whole sprite. */
  bounds: Box;
  /** Left arm region (shoulder row and the column of the hand), for waving. */
  arm: { shoulderY: number; x: number } | null;
};

export const FRAME_EDITS = [
  "blink",
  "laugh",
  "talk",
  "blush",
  "surprised",
  "lookLeft",
  "lookRight",
  "lookDown",
  "sad",
  "back",
  "breathe",
  "crouch",
  "waveA",
  "waveB",
] as const;
export type FrameEdit = (typeof FRAME_EDITS)[number];

const MOUTH_DARK: RGB = [90, 36, 40];
const BLUSH: RGB = [239, 112, 128];
const BLUSH_SOFT: RGB = [246, 160, 160];

const lum = ([r, g, b]: RGB) => 0.3 * r + 0.59 * g + 0.11 * b;
const same = (a: RGB | null, b: RGB | null) => !!a && !!b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
const key = (c: RGB) => (c[0] << 16) | (c[1] << 8) | c[2];

function get(px: Pixels, x: number, y: number): RGB | null {
  if (x < 0 || y < 0 || x >= px.w || y >= px.h) return null;
  const o = (y * px.w + x) * 4;
  if (px.data[o + 3] < 128) return null;
  return [px.data[o], px.data[o + 1], px.data[o + 2]];
}

function set(px: Pixels, x: number, y: number, c: RGB | null) {
  if (x < 0 || y < 0 || x >= px.w || y >= px.h) return;
  const o = (y * px.w + x) * 4;
  if (!c) {
    px.data[o + 3] = 0;
    return;
  }
  px.data[o] = c[0];
  px.data[o + 1] = c[1];
  px.data[o + 2] = c[2];
  px.data[o + 3] = 255;
}

/** The most common colour inside a box (optionally filtered). */
function dominant(px: Pixels, box: Box, ok: (c: RGB) => boolean = () => true): RGB | null {
  const counts = new Map<number, { c: RGB; n: number }>();
  for (let y = box.y0; y <= box.y1; y++)
    for (let x = box.x0; x <= box.x1; x++) {
      const c = get(px, x, y);
      if (!c || !ok(c)) continue;
      const k = key(c);
      const e = counts.get(k);
      if (e) e.n++;
      else counts.set(k, { c, n: 1 });
    }
  let best: { c: RGB; n: number } | null = null;
  for (const e of counts.values()) if (!best || e.n > best.n) best = e;
  return best?.c ?? null;
}

function opaqueBounds(px: Pixels): Box {
  let x0 = px.w, y0 = px.h, x1 = -1, y1 = -1;
  for (let y = 0; y < px.h; y++)
    for (let x = 0; x < px.w; x++)
      if (get(px, x, y)) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
  return x1 < 0 ? { x0: 0, y0: 0, x1: px.w - 1, y1: px.h - 1 } : { x0, y0, x1, y1 };
}

/** Find the face and body landmarks of a front-facing chibi sprite. */
export function analyzeSprite(px: Pixels): FaceMap {
  const bounds = opaqueBounds(px);
  const h = bounds.y1 - bounds.y0 + 1;
  const outline = dominant(px, bounds, (c) => lum(c) < 60) ?? [36, 24, 15];
  // The face sits in the upper half: look for skin from ~30% to ~55% of the sprite's height.
  const cx = Math.round((bounds.x0 + bounds.x1) / 2);
  const faceBox: Box = { x0: cx - 6, y0: bounds.y0 + Math.round(h * 0.3), x1: cx + 6, y1: bounds.y0 + Math.round(h * 0.5) };
  const skin = dominant(px, faceBox, (c) => lum(c) > 45 && !same(c, outline));
  const legY = bounds.y1 - Math.max(5, Math.round(h * 0.22));
  const base: FaceMap = { outline, skin, hair: null, cloth: null, eyes: null, mouth: null, neckY: bounds.y0 + Math.round(h * 0.5), legY, bounds, arm: null };
  if (!skin) return base;

  // Eyes: pixels clearly darker than the skin, with skin on both sides in the same row (so hair and
  // outline don't count). They are grouped into connected clusters; the eyes are the highest pair of
  // small clusters, one each side of the middle (a mouth or a beard lower down is never an eye).
  const darkLimit = Math.min(75, lum(skin) - 35);
  const isSkin = (x: number, y: number) => same(get(px, x, y), skin);
  // Skin or its shading (a shaded cheek or the darker side of the face).
  const skinLike = (x: number, y: number) => {
    const c = get(px, x, y);
    return !!c && !same(c, outline) && Math.abs(lum(c) - lum(skin)) < 30 && Math.abs(c[0] - skin[0]) < 48;
  };
  const hasSkinWithin = (x: number, y: number, dir: -1 | 1) => [1, 2, 3].some((d) => skinLike(x + dir * d, y));
  const dark = new Set<number>();
  for (let y = faceBox.y0 - 2; y <= faceBox.y1 + 1; y++)
    for (let x = bounds.x0 + 1; x < bounds.x1; x++) {
      const c = get(px, x, y);
      if (c && lum(c) < darkLimit && hasSkinWithin(x, y, -1) && hasSkinWithin(x, y, 1)) dark.add(y * 32 + x);
    }
  const clusters: { x: number; y: number }[][] = [];
  const seen = new Set<number>();
  for (const k of dark) {
    if (seen.has(k)) continue;
    const group: { x: number; y: number }[] = [];
    const stack = [k];
    seen.add(k);
    while (stack.length) {
      const q = stack.pop()!;
      const qx = q % 32;
      const qy = Math.floor(q / 32);
      group.push({ x: qx, y: qy });
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const n = (qy + dy) * 32 + qx + dx;
        if (dark.has(n) && !seen.has(n)) {
          seen.add(n);
          stack.push(n);
        }
      }
    }
    clusters.push(group);
  }
  const toBox = (pts: { x: number; y: number }[]): Box | null =>
    pts.length ? { x0: Math.min(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), x1: Math.max(...pts.map((p) => p.x)), y1: Math.max(...pts.map((p) => p.y)) } : null;
  const small = (b: Box | null): b is Box => !!b && b.x1 - b.x0 <= 3 && b.y1 - b.y0 <= 3;
  // Real eyes are at least two pixels; single dark pixels (a fringe tip) are only used if nothing else fits.
  const pairUp = (minSize: number) => {
    const boxes = clusters.filter((g) => g.length >= minSize).map(toBox).filter(small).sort((p, q) => p.y0 - q.y0);
    for (const l of boxes.filter((b) => b.x1 < cx)) for (const r of boxes.filter((b) => b.x0 >= cx)) if (Math.abs(l.y1 - r.y1) <= 1) return [l, r] as const;
    return null;
  };
  const pair = pairUp(2) ?? pairUp(1);
  const left: Box | null = pair?.[0] ?? null;
  const right: Box | null = pair?.[1] ?? null;
  const hairBox: Box = { x0: bounds.x0, y0: bounds.y0, x1: bounds.x1, y1: (left?.y0 ?? faceBox.y0) - 3 };
  const hair = dominant(px, hairBox, (c) => lum(c) >= 35 && !same(c, outline) && !same(c, skin));

  let mouth: Box | null = null;
  if (left && right) {
    const eyeBottom = Math.max(left.y1, right.y1);
    for (let y = eyeBottom + 1; y <= eyeBottom + 3 && !mouth; y++) {
      const pts: { x: number; y: number }[] = [];
      for (let x = left.x1 + 1; x < right.x0; x++) {
        const c = get(px, x, y);
        if (c && !same(c, skin) && isSkin(x - 1, y) !== isSkin(x, y)) pts.push({ x, y });
        else if (c && !same(c, skin)) pts.push({ x, y });
      }
      mouth = toBox(pts.filter((p) => isSkin(p.x, p.y - 1)));
    }
    if (!mouth) {
      const mx = Math.floor((left.x1 + right.x0) / 2);
      mouth = { x0: mx, y0: eyeBottom + 1, x1: mx + 1, y1: eyeBottom + 1 };
    }
  }
  const neckY = mouth ? mouth.y1 + 2 : base.neckY;
  const cloth = dominant(px, { x0: cx - 4, y0: neckY + 2, x1: cx + 4, y1: Math.min(legY - 1, neckY + 5) }, (c) => !same(c, outline) && !same(c, skin) && lum(c) >= 30);

  // Left arm: the leftmost opaque column a few rows under the neck.
  let arm: FaceMap["arm"] = null;
  for (let x = bounds.x0; x <= cx && !arm; x++)
    for (let y = neckY + 2; y <= Math.min(legY, neckY + 6); y++)
      if (get(px, x, y)) {
        arm = { shoulderY: neckY + 2, x: x + 1 };
        break;
      }

  return {
    ...base,
    hair,
    cloth,
    eyes: left && right ? { left, right, dark: dominant(px, { x0: left.x0, y0: left.y0, x1: right.x1, y1: right.y1 }, (c) => lum(c) < 75) ?? outline } : null,
    mouth,
    neckY,
    arm,
  };
}

function clone(px: Pixels): Pixels {
  return { w: px.w, h: px.h, data: new Uint8ClampedArray(px.data) };
}

/** Repaint an eye box with skin (keeps whatever isn't inside the face). */
function clearEye(out: Pixels, b: Box, skin: RGB) {
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) set(out, x, y, skin);
}

/** Move a band of rows down by one pixel (the row under the band is covered). */
function dipRows(out: Pixels, src: Pixels, lastRow: number) {
  for (let y = lastRow; y >= 0; y--) for (let x = 0; x < out.w; x++) set(out, x, y + 1, get(src, x, y));
  for (let x = 0; x < out.w; x++) set(out, x, 0, null);
}

/** Apply edits in a fixed order (face first, then body) to a copy of the sprite. */
export function makeFrame(src: Pixels, face: FaceMap, edits: readonly FrameEdit[]): Pixels {
  const out = clone(src);
  const has = (e: FrameEdit) => edits.includes(e);
  const { eyes, skin, mouth } = face;

  if (has("back") && skin) {
    // The back of the head: every face pixel above the chin becomes hair.
    const hair = face.hair ?? face.outline;
    const isFace = (c: RGB | null) => !!c && !same(c, face.outline) && !same(c, hair) && lum(c) > 60;
    for (let y = face.bounds.y0; y <= (mouth?.y1 ?? face.neckY - 2) + 2; y++)
      for (let x = face.bounds.x0; x <= face.bounds.x1; x++) {
        const c = get(src, x, y);
        if (isFace(c) || (eyes && inBox(x, y, eyes.left)) || (eyes && inBox(x, y, eyes.right))) set(out, x, y, hair);
      }
  } else if (eyes && skin) {
    // Where the eyes look: one pixel left/right/down. Combined edits shift once (no smears).
    const dx = (has("lookRight") ? 1 : 0) - (has("lookLeft") ? 1 : 0);
    const dy = has("lookDown") ? 1 : 0;
    const closed = has("blink") || has("laugh");
    const boxes = [eyes.left, eyes.right];
    if (dx || dy || closed) for (const b of boxes) clearEye(out, b, skin);
    const moved = boxes.map((b) => ({ x0: b.x0 + dx, y0: b.y0 + dy, x1: b.x1 + dx, y1: b.y1 + dy }));
    if (closed) {
      // Closed eyes are a line on the bottom row; laughing eyes squint one row higher (a happy arc).
      for (const b of moved) {
        const y = has("laugh") ? Math.max(b.y0, b.y1 - 1) : b.y1;
        for (let x = b.x0; x <= b.x1; x++) set(out, x, y, eyes.dark);
      }
    } else if (dx || dy) {
      boxes.forEach((b) => {
        for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) set(out, x + dx, y + dy, get(src, x, y));
      });
    }
    if (has("surprised") && !closed) {
      for (const b of moved) for (let x = b.x0; x <= b.x1; x++) set(out, x, b.y0 - 1, eyes.dark);
    }
    if (has("sad")) {
      // Brows tilt: one dark pixel over the inner corner of each eye.
      set(out, eyes.left.x1, eyes.left.y0 - 2, eyes.dark);
      set(out, eyes.right.x0, eyes.right.y0 - 2, eyes.dark);
    }
    if (has("blush")) {
      const y = Math.max(eyes.left.y1, eyes.right.y1) + 1;
      const cheeks = [eyes.left.x0 - 1, eyes.left.x0, eyes.right.x1, eyes.right.x1 + 1];
      for (const x of cheeks) {
        const c = get(src, x, y);
        if (c && !same(c, face.outline) && lum(c) > 70) set(out, x, y, BLUSH);
        const below = get(src, x, y + 1);
        if (below && same(below, skin)) set(out, x, y + 1, BLUSH_SOFT);
      }
    }
    if (mouth && (has("talk") || has("laugh") || has("surprised"))) {
      for (let x = mouth.x0; x <= mouth.x1; x++) set(out, x, mouth.y0, MOUTH_DARK);
      if (has("laugh") || has("surprised")) for (let x = mouth.x0; x <= mouth.x1; x++) if (same(get(src, x, mouth.y1 + 1), skin)) set(out, x, mouth.y1 + 1, MOUTH_DARK);
    }
    if (mouth && has("sad")) {
      // A flat, dark mouth line.
      for (let x = mouth.x0; x <= mouth.x1; x++) set(out, x, mouth.y0, eyes.dark);
    }
  }

  // Body edits work on any sprite, face or not.
  if (has("waveA") || has("waveB")) {
    const arm = face.arm;
    if (arm) {
      const cloth = face.cloth ?? face.outline;
      const hand = skin ?? cloth;
      // Hide the hanging hand: the arm column under the shoulder takes the sleeve colour.
      for (let y = arm.shoulderY + 1; y <= face.legY; y++) {
        const c = get(out, arm.x, y);
        if (c && skin && same(c, skin)) set(out, arm.x, y, face.outline);
      }
      // A raised arm beside the head: sleeve, then a 2×2 hand, all outlined.
      const off = has("waveB") ? -1 : 0;
      const sx = arm.x - 2 + off;
      const top = arm.shoulderY - 6;
      for (let y = top - 1; y <= arm.shoulderY; y++) for (let x = sx - 1; x <= sx + 2; x++) if (!get(out, x, y)) set(out, x, y, face.outline);
      set(out, sx, top, hand);
      set(out, sx + 1, top, hand);
      set(out, sx, top + 1, hand);
      set(out, sx + 1, top + 1, hand);
      for (let y = top + 2; y < arm.shoulderY; y++) {
        set(out, sx + (y > top + 3 ? 1 : 0), y, cloth);
        set(out, sx + 1 + (y > top + 3 ? 1 : 0), y, cloth);
      }
    }
  }
  if (has("breathe")) dipRows(out, clone(out), face.neckY - 1);
  if (has("crouch")) dipRows(out, clone(out), face.legY - 1);
  return out;
}

const inBox = (x: number, y: number, b: Box) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;

/* ------------------------------------------------------------------------ clips
 * A clip is a short sequence of frames. `dy` lifts the whole sprite by whole
 * art pixels (a jump), `flip` mirrors it (turning to face the other way).
 */
export type ClipStep = { edits: FrameEdit[]; ms: number; dy?: number; flip?: boolean };
export type Clip = ClipStep[];

export const CLIP_IDS = ["idle", "walk", "blink", "wave", "jump", "turn", "laugh", "blush", "surprised", "glanceLeft", "glanceRight", "talk", "nod", "shrug", "sigh"] as const;
export type ClipId = (typeof CLIP_IDS)[number];

export const CLIPS: Record<ClipId, Clip> = {
  idle: [
    { edits: [], ms: 900 },
    { edits: ["breathe"], ms: 700 },
  ],
  // A one-pixel step bob while walking (the body dips on every other step).
  walk: [
    { edits: [], ms: 130 },
    { edits: ["crouch"], ms: 130 },
  ],
  blink: [
    { edits: ["blink"], ms: 120 },
    { edits: [], ms: 80 },
  ],
  wave: [
    { edits: ["waveA"], ms: 180 },
    { edits: ["waveB"], ms: 180 },
    { edits: ["waveA", "laugh"], ms: 180 },
    { edits: ["waveB", "laugh"], ms: 180 },
    { edits: ["waveA"], ms: 220 },
    { edits: [], ms: 120 },
  ],
  jump: [
    { edits: ["crouch"], ms: 110 },
    { edits: ["surprised"], ms: 90, dy: 4 },
    { edits: ["laugh"], ms: 150, dy: 7 },
    { edits: ["laugh"], ms: 100, dy: 4 },
    { edits: ["crouch"], ms: 110 },
    { edits: [], ms: 120 },
  ],
  turn: [
    { edits: ["lookLeft"], ms: 160 },
    { edits: ["back"], ms: 900 },
    { edits: ["back", "breathe"], ms: 500 },
    { edits: ["lookRight"], ms: 160 },
  ],
  laugh: [
    { edits: ["laugh"], ms: 140 },
    { edits: ["laugh", "breathe"], ms: 140 },
    { edits: ["laugh"], ms: 140 },
    { edits: ["laugh", "breathe"], ms: 140 },
    { edits: ["laugh"], ms: 160 },
    { edits: [], ms: 120 },
  ],
  blush: [
    { edits: ["blush", "lookDown"], ms: 900 },
    { edits: ["blush", "lookDown", "breathe"], ms: 500 },
    { edits: ["blush", "blink"], ms: 140 },
    { edits: ["blush"], ms: 600 },
  ],
  surprised: [
    { edits: ["surprised"], ms: 90, dy: 2 },
    { edits: ["surprised"], ms: 700 },
    { edits: ["blink"], ms: 110 },
    { edits: [], ms: 120 },
  ],
  glanceLeft: [
    { edits: ["lookLeft"], ms: 1100 },
    { edits: ["lookLeft", "blink"], ms: 110 },
    { edits: ["lookLeft"], ms: 500 },
  ],
  glanceRight: [
    { edits: ["lookRight"], ms: 1100 },
    { edits: ["lookRight", "blink"], ms: 110 },
    { edits: ["lookRight"], ms: 500 },
  ],
  talk: [
    { edits: ["talk"], ms: 140 },
    { edits: [], ms: 120 },
    { edits: ["talk"], ms: 140 },
    { edits: ["breathe"], ms: 140 },
    { edits: ["talk"], ms: 140 },
    { edits: [], ms: 160 },
  ],
  nod: [
    { edits: ["breathe", "lookDown"], ms: 180 },
    { edits: [], ms: 160 },
    { edits: ["breathe", "lookDown"], ms: 180 },
    { edits: [], ms: 200 },
  ],
  shrug: [
    { edits: ["crouch", "lookRight"], ms: 200 },
    { edits: ["lookRight"], ms: 300 },
    { edits: ["blink"], ms: 120 },
  ],
  sigh: [
    { edits: ["sad", "lookDown"], ms: 700 },
    { edits: ["sad", "lookDown", "breathe"], ms: 600 },
    { edits: ["sad", "blink"], ms: 140 },
    { edits: ["sad"], ms: 500 },
  ],
};

/** Total length of a clip in ms. */
export const clipLength = (c: Clip) => c.reduce((s, step) => s + step.ms, 0);
