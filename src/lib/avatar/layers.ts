/**
 * LAYERED AVATARS — the offline pixel avatar designer's art and data.
 * --------------------------------------------------------------------------
 * An avatar is a small recipe (`AvatarLook`): one choice + colour per layer.
 * `renderAvatar` paints the layers, back to front, into a 32×32 pixel buffer
 * that follows PIXEL_ART_STYLE_GUIDE.md:
 *
 *   - one pixel grid, whole-pixel clusters, no gradients or anti-aliasing
 *   - flat tones with light from the upper left (shadow on the right / bottom)
 *   - one warm-brown 1 px outline around the whole figure (never black)
 *   - the face sits where every built-in sprite has it (eyes on rows 12–13),
 *     so the animation frames in lib/sprites/frames.ts (blink, blush, wave…)
 *     work on designed avatars exactly as on the built-in cast
 *
 * The recipe is saved WITH the sprite (`CharacterArt.avatar`), never just the
 * flattened picture, so a saved avatar can be reopened and edited layer by
 * layer. `normalizeAvatar` reads any older or partial recipe safely: missing
 * or unknown values fall back to defaults, nothing throws.
 *
 * Pure TypeScript (no DOM), so it runs in tests and on the server.
 */
import type { Pixels } from "../sprites/frames";

export const AVATAR_VERSION = 1;

export const AVATAR_OPTIONS = {
  body: ["average", "slim", "sturdy"],
  face: ["round", "oval", "square"],
  eyes: ["dot", "wide", "sleepy", "sharp"],
  brows: ["soft", "straight", "arched", "none"],
  mouth: ["smile", "flat", "open", "smirk"],
  hairFront: ["fringe", "side", "curtain", "spiky", "parted", "swept", "messy", "bald"],
  hairBack: ["none", "short", "bob", "long", "wavy", "ponytail", "pigtails", "buns", "topknot", "braid"],
  top: ["tee", "sweater", "blouse", "vest", "hoodie", "striped", "collar", "overalls", "turtleneck"],
  bottom: ["trousers", "cuffed", "shorts", "skirt", "longskirt"],
  dress: ["none", "simple", "robe", "pinafore"],
  coat: ["none", "jacket", "cloak", "longcoat"],
  shoes: ["boots", "sneakers", "slippers", "sandals"],
  hat: ["none", "beret", "cap", "straw", "beanie", "witch", "bandana", "crown"],
  glasses: ["none", "round", "square", "shades"],
  jewelry: ["none", "earrings", "necklace", "hairpin"],
  accessory: ["none", "scarf", "bag", "flower", "bow"],
} as const;
export type AvatarPart = keyof typeof AVATAR_OPTIONS;

export const AVATAR_COLORS = {
  skin: ["#ffd9bf", "#f2c09a", "#d99a74", "#b97959", "#8a5640", "#5f3a2b"],
  eyeColor: ["#2f1f19", "#2c3e7a", "#24573a", "#6b3d12", "#5a2a6e"],
  hairColor: ["#2e2624", "#5a3a28", "#8a3f22", "#c08a3e", "#e8c870", "#b8b2b0", "#a85c8a", "#4f7a8c"],
  topColor: ["#2f7466", "#8c3a2c", "#9c83bf", "#d8a458", "#657da9", "#e8e0d0", "#4a6028"],
  bottomColor: ["#5c4232", "#4a5058", "#2e3a5c", "#8a6a48", "#6b4a6e"],
  dressColor: ["#c96776", "#668f83", "#9c83bf", "#d8a458", "#3e5a8a", "#e8e0d0"],
  coatColor: ["#7a4a2e", "#3e5a4a", "#5a4a7a", "#a83a3a", "#c8b48a"],
  shoeColor: ["#4d3024", "#2e2a28", "#8a3a2c", "#e8e0d0"],
  hatColor: ["#8c3a2c", "#2f4a6e", "#3a3a3a", "#d8a458", "#6e8a3a"],
  accentColor: ["#f08aa8", "#f0c850", "#7ac8d8", "#a8d878", "#c89ae8"],
} as const;
export type AvatarColor = keyof typeof AVATAR_COLORS;

export type AvatarLook = { v: number } & { [K in AvatarPart]: (typeof AVATAR_OPTIONS)[K][number] } & { [K in AvatarColor]: string };

export const DEFAULT_AVATAR: AvatarLook = {
  v: AVATAR_VERSION,
  body: "average",
  face: "round",
  eyes: "dot",
  brows: "soft",
  mouth: "smile",
  hairFront: "fringe",
  hairBack: "short",
  top: "sweater",
  bottom: "trousers",
  dress: "none",
  coat: "none",
  shoes: "boots",
  hat: "none",
  glasses: "none",
  jewelry: "none",
  accessory: "none",
  skin: AVATAR_COLORS.skin[1],
  eyeColor: AVATAR_COLORS.eyeColor[0],
  hairColor: AVATAR_COLORS.hairColor[1],
  topColor: AVATAR_COLORS.topColor[0],
  bottomColor: AVATAR_COLORS.bottomColor[0],
  dressColor: AVATAR_COLORS.dressColor[0],
  coatColor: AVATAR_COLORS.coatColor[0],
  shoeColor: AVATAR_COLORS.shoeColor[0],
  hatColor: AVATAR_COLORS.hatColor[0],
  accentColor: AVATAR_COLORS.accentColor[0],
};

const HEX = /^#[0-9a-f]{6}$/i;

/** Read a saved recipe from any version: unknown or missing values become defaults. Never throws. */
export function normalizeAvatar(raw: unknown): AvatarLook | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const out = { ...DEFAULT_AVATAR } as Record<string, unknown>;
  for (const part of Object.keys(AVATAR_OPTIONS) as AvatarPart[]) if ((AVATAR_OPTIONS[part] as readonly string[]).includes(r[part] as string)) out[part] = r[part];
  for (const c of Object.keys(AVATAR_COLORS) as AvatarColor[]) if (typeof r[c] === "string" && HEX.test(r[c] as string)) out[c] = (r[c] as string).toLowerCase();
  out.v = AVATAR_VERSION;
  return out as AvatarLook;
}

/** A random but coherent avatar (seeded for tests). */
export function randomAvatar(rand: () => number = Math.random): AvatarLook {
  const pickOf = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const look = { ...DEFAULT_AVATAR } as Record<string, unknown>;
  for (const part of Object.keys(AVATAR_OPTIONS) as AvatarPart[]) look[part] = pickOf(AVATAR_OPTIONS[part]);
  for (const c of Object.keys(AVATAR_COLORS) as AvatarColor[]) look[c] = pickOf(AVATAR_COLORS[c]);
  // Keep extras rare so a random avatar doesn't look like a costume box.
  for (const extra of ["hat", "glasses", "jewelry", "accessory", "coat", "dress"] as const) if (rand() < 0.55) look[extra] = "none";
  return look as AvatarLook;
}

/** The avatar designer before layers existed (components/game/DressUp.tsx): carry an old look across. */
export function fromLegacyLook(old: { hair?: string; outfit?: string; accessory?: string; hairColor?: string; clothColor?: string; skin?: string }): AvatarLook {
  const hair: Record<string, Pick<AvatarLook, "hairFront" | "hairBack">> = {
    short: { hairFront: "side", hairBack: "short" },
    bob: { hairFront: "fringe", hairBack: "short" },
    long: { hairFront: "curtain", hairBack: "long" },
    bun: { hairFront: "fringe", hairBack: "buns" },
  };
  return normalizeAvatar({
    ...DEFAULT_AVATAR,
    ...(old.hair ? hair[old.hair] : {}),
    dress: old.outfit === "dress" ? "simple" : "none",
    coat: old.outfit === "coat" ? "jacket" : "none",
    top: old.outfit === "overalls" ? "tee" : "sweater",
    hat: old.accessory === "hat" ? "beret" : "none",
    glasses: old.accessory === "glasses" ? "round" : "none",
    accessory: old.accessory === "bow" ? "bow" : "none",
    hairColor: old.hairColor,
    topColor: old.clothColor,
    dressColor: old.clothColor,
    coatColor: old.clothColor,
    skin: old.skin,
  })!;
}

/* --------------------------------------------------------------------- drawing */

type RGB = [number, number, number];
const OUTLINE: RGB = [36, 24, 15];
const rgb = (hex: string): RGB => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const shade = (c: RGB, d: number): RGB => c.map((v) => Math.max(0, Math.min(255, Math.round(v + d)))) as RGB;
const lum = ([r, g, b]: RGB) => 0.3 * r + 0.59 * g + 0.11 * b;

class Canvas32 {
  data = new Uint8ClampedArray(32 * 32 * 4);
  set(x: number, y: number, c: RGB | null) {
    if (x < 0 || y < 0 || x > 31 || y > 31) return;
    const o = (y * 32 + x) * 4;
    if (!c) {
      this.data[o + 3] = 0;
      return;
    }
    this.data[o] = c[0];
    this.data[o + 1] = c[1];
    this.data[o + 2] = c[2];
    this.data[o + 3] = 255;
  }
  opaque(x: number, y: number) {
    return x >= 0 && y >= 0 && x < 32 && y < 32 && this.data[(y * 32 + x) * 4 + 3] > 0;
  }
  /** A flat block with a one-step shadow on its right column (light from the upper left). */
  block(x0: number, y0: number, x1: number, y1: number, c: RGB, shadow = true) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, shadow && x === x1 && x1 > x0 ? shade(c, -30) : c);
  }
  px(points: [number, number][], c: RGB | null) {
    for (const [x, y] of points) this.set(x, y, c);
  }
  /** Warm 1 px outline around everything drawn so far. */
  outline() {
    const edge: [number, number][] = [];
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++)
        if (!this.opaque(x, y) && (this.opaque(x - 1, y) || this.opaque(x + 1, y) || this.opaque(x, y - 1) || this.opaque(x, y + 1))) edge.push([x, y]);
    this.px(edge, OUTLINE);
  }
}

/** Paint the avatar as a 32×32 standing sprite. */
export function renderAvatar(look: AvatarLook): Pixels {
  const cv = new Canvas32();
  const skin = rgb(look.skin);
  const hair = rgb(look.hairColor);
  const hairDark = shade(hair, -32);
  const top = rgb(look.topColor);
  const bottom = rgb(look.bottomColor);
  const dress = rgb(look.dressColor);
  const coat = rgb(look.coatColor);
  const shoes = rgb(look.shoeColor);
  const hat = rgb(look.hatColor);
  const accent = rgb(look.accentColor);
  // Eyes always read darker than the skin (and so can blink): darken them on deep skin tones.
  let eye = rgb(look.eyeColor);
  while (lum(eye) > Math.min(60, lum(skin) - 42) && lum(eye) > 6) eye = shade(eye, -12);
  // Body width: slim narrows the torso by one pixel per side, sturdy widens it.
  const w = look.body === "slim" ? 1 : look.body === "sturdy" ? -1 : 0;
  const tx0 = 10 + w;
  const tx1 = 21 - w;

  // 1 · Back hair (behind everything).
  if (look.hairBack === "short") cv.block(8, 4, 23, 15, hairDark, false);
  if (look.hairBack === "long") cv.block(7, 4, 24, 24, hairDark, false);
  if (look.hairBack === "bob") cv.block(7, 4, 24, 17, hairDark, false);
  if (look.hairBack === "wavy") {
    cv.block(7, 4, 24, 23, hairDark, false);
    // Wavy edges: every third row pushes out one pixel, the ends are scalloped.
    for (let y = 7; y <= 22; y += 3) cv.px([[6, y], [25, y]], hairDark);
    for (let x = 8; x <= 23; x += 3) cv.set(x, 24, hairDark);
  }
  if (look.hairBack === "pigtails") {
    cv.block(8, 4, 23, 12, hairDark, false);
    cv.block(4, 9, 6, 19, hair);
    cv.block(25, 9, 27, 19, shade(hair, -20));
    cv.px([[5, 9], [26, 9]], accent);
  }
  if (look.hairBack === "topknot") {
    cv.block(8, 4, 23, 12, hairDark, false);
    cv.block(13, 0, 18, 2, hair);
    cv.block(14, 3, 17, 3, shade(hair, -40), false);
  }
  if (look.hairBack === "ponytail") {
    cv.block(8, 4, 23, 13, hairDark, false);
    cv.block(23, 8, 25, 21, hairDark, false);
  }
  if (look.hairBack === "buns") {
    cv.block(6, 1, 10, 5, hair);
    cv.block(21, 1, 25, 5, hair);
    cv.block(8, 4, 23, 12, hairDark, false);
  }
  if (look.hairBack === "braid") {
    cv.block(8, 4, 23, 13, hairDark, false);
    for (let y = 14; y <= 25; y++) cv.block(21 + (y % 2), y, 22 + (y % 2), y, y % 3 ? hair : hairDark, false);
  }
  if (look.coat === "cloak") cv.block(tx0 - 2, 17, tx1 + 2, 27, shade(coat, -20), false);

  // 2 · Legs and shoes.
  cv.block(12, 25, 14, 29, skin, false);
  cv.block(17, 25, 19, 29, shade(skin, -18), false);
  const boots = look.shoes === "boots";
  const shoeTop = boots ? 27 : look.shoes === "sandals" ? 30 : 29;
  cv.block(11, shoeTop, 14, 30, shoes);
  cv.block(17, shoeTop, 20, 30, shoes);
  if (look.shoes === "sandals") cv.px([[12, 29], [18, 29]], shoes);
  if (look.shoes === "sneakers") cv.px([[11, 30], [12, 30], [17, 30], [18, 30]], [240, 236, 228]);
  if (look.shoes === "slippers") cv.px([[12, 29], [18, 29]], accent);

  // 3 · Bottoms (or a dress, which replaces top and bottom).
  if (look.dress === "none") {
    if (look.bottom === "trousers" || look.bottom === "cuffed") {
      cv.block(11, 24, 20, 26, bottom);
      cv.block(11, 27, 14, 28, bottom, false);
      cv.block(17, 27, 20, 28, shade(bottom, -22), false);
      if (look.bottom === "cuffed") {
        cv.block(11, 28, 14, 28, shade(bottom, 34), false);
        cv.block(17, 28, 20, 28, shade(bottom, 20), false);
      }
    } else if (look.bottom === "shorts") cv.block(11, 24, 20, 26, bottom);
    else if (look.bottom === "longskirt") {
      cv.block(10, 24, 21, 26, bottom);
      cv.block(9, 27, 22, 28, bottom);
      cv.px([[9, 28], [22, 28]], shade(bottom, -30));
    }
    else {
      cv.block(10, 24, 21, 27, bottom);
      cv.px([[10, 27], [21, 27]], shade(bottom, -30));
    }
  }

  // 4 · Arms, torso and hands.
  const sleeve = look.dress !== "none" ? dress : top;
  const bare = look.top === "vest" && look.dress === "none";
  cv.block(tx0 - 2, 18, tx0 - 1, 23, bare ? skin : sleeve, false);
  cv.block(tx1 + 1, 18, tx1 + 2, 23, bare ? shade(skin, -18) : shade(sleeve, -30), false);
  cv.block(tx0 - 2, 24, tx0 - 1, 24, skin, false);
  cv.block(tx1 + 1, 24, tx1 + 2, 24, shade(skin, -18), false);
  if (look.dress === "none") {
    cv.block(tx0, 17, tx1, 24, top);
    if (look.top === "sweater") cv.block(tx0, 23, tx1, 23, shade(top, 28), false);
    if (look.top === "blouse") cv.px([[15, 17], [16, 17], [15, 18], [16, 18]], [244, 238, 226]);
    if (look.top === "tee") cv.px([[14, 17], [15, 17], [16, 17], [17, 17]], skin);
    if (look.top === "vest") cv.block(15, 17, 16, 24, shade(top, 24), false);
    const cream: RGB = [244, 238, 226];
    if (look.top === "hoodie") {
      cv.block(13, 17, 18, 17, shade(top, -30), false);
      cv.px([[14, 18], [14, 19], [17, 18], [17, 19]], cream);
      cv.block(13, 22, 18, 22, shade(top, -24), false);
      cv.px([[13, 21], [18, 21]], shade(top, 26));
      cv.block(13, 23, 18, 23, shade(top, 15), false);
    }
    if (look.top === "striped") for (const y of [18, 20, 22]) cv.block(tx0, y, tx1 - 1, y, cream, false);
    if (look.top === "collar") {
      cv.px([[13, 17], [14, 17], [14, 18], [17, 17], [18, 17], [17, 18]], cream);
      cv.px([[15, 19], [15, 21], [15, 23]], shade(top, -50));
    }
    if (look.top === "overalls") {
      // Bib and straps in the bottoms' colour, with brass buttons.
      cv.block(12, 20, 19, 24, bottom);
      cv.px([[12, 17], [12, 18], [12, 19], [19, 17], [19, 18], [19, 19]], bottom);
      cv.px([[12, 20], [19, 20]], [240, 200, 80]);
    }
    if (look.top === "turtleneck") cv.block(13, 17, 18, 17, shade(top, 22), false);
  } else {
    cv.block(tx0, 17, tx1, 24, dress);
    cv.block(tx0 - 1, 25, tx1 + 1, 27, dress);
    cv.px([[tx0 - 1, 27], [tx1 + 1, 27]], shade(dress, -30));
    if (look.dress === "robe") {
      // Crossed collar, contrasting waist sash and two stepped fabric folds.
      const trim = shade(dress, 46);
      cv.px([[13, 17], [14, 18], [15, 19], [16, 20], [18, 17], [17, 18], [16, 19]], trim);
      cv.block(tx0 + 1, 22, tx1 - 1, 23, shade(dress, -35), false);
      cv.px([[15, 22], [16, 22]], accent);
      cv.px([[12, 25], [12, 26], [12, 27], [19, 25], [20, 26], [20, 27]], shade(dress, -24));
      cv.block(tx0 + 1, 27, tx1 - 1, 27, trim, false);
    }
    if (look.dress === "pinafore") {
      cv.block(13, 17, 18, 21, [244, 238, 226], false);
      cv.block(12, 17, 13, 19, dress, false);
      cv.block(18, 17, 19, 19, shade(dress, -24), false);
      cv.px([[13, 20], [18, 20]], accent);
      cv.block(tx0 + 1, 24, tx1 - 1, 24, shade(dress, -26), false);
      cv.px([[12, 25], [11, 26], [20, 25], [21, 26]], shade(dress, -26));
      cv.block(tx0, 27, tx1, 27, shade(dress, 28), false);
    }
    if (look.dress === "simple") cv.block(tx0, 24, tx1, 24, shade(dress, 26), false);
  }
  if (look.coat === "jacket" || look.coat === "longcoat") {
    const end = look.coat === "longcoat" ? 28 : 24;
    cv.block(tx0 - 1, 17, 13, end, coat, false);
    cv.block(18, 17, tx1 + 1, end, shade(coat, -26), false);
    cv.block(tx0 - 2, 18, tx0 - 1, 23, coat, false);
    cv.block(tx1 + 1, 18, tx1 + 2, 23, shade(coat, -30), false);
  }
  if (look.coat === "cloak") {
    cv.block(tx0 - 2, 17, 13, 26, coat, false);
    cv.block(18, 17, tx1 + 2, 26, shade(coat, -26), false);
    cv.px([[15, 17], [16, 17]], accent);
    cv.px([[tx0 - 1, 18], [tx0, 17], [tx0 + 1, 18]], shade(coat, 32));
    cv.block(12, 20, 12, 25, shade(coat, 16), false);
    cv.block(19, 20, 19, 25, shade(coat, -40), false);
    cv.px([[tx0 - 1, 26], [tx0, 26], [tx1, 26], [tx1 + 1, 26]], shade(coat, -28));
  }
  if (look.accessory === "scarf") {
    cv.block(tx0, 17, tx1, 18, accent, false);
    cv.block(tx0 + 1, 17, tx1 - 2, 17, shade(accent, 27), false);
    cv.block(18, 19, 19, 21, shade(accent, -24), false);
    cv.px([[18, 21], [19, 21]], shade(accent, 20));
  }
  if (look.accessory === "bag") {
    cv.px([[13, 17], [14, 18], [15, 19], [16, 20], [17, 21], [18, 22]], shade(accent, -60));
    cv.block(19, 22, 23, 25, accent);
  }
  if (look.jewelry === "necklace") cv.px([[13, 18], [14, 19], [15, 19], [16, 19], [17, 19], [18, 18]], [240, 200, 80]);

  // 5 · Neck and head (the face shape trims corners and width).
  cv.block(15, 16, 16, 17, shade(skin, -18), false);
  // Same width for every face (the eyes keep skin on both sides); the shape is in the chin.
  const hx0 = 9;
  const hx1 = 22;
  cv.block(hx0, 5, hx1, 16, skin, false);
  cv.block(hx1 - 1, 7, hx1, 16, shade(skin, -14), false);
  const cut = look.face === "square" ? 1 : 2;
  for (let i = 0; i < cut; i++)
    for (let j = 0; j < cut - i; j++) {
      cv.set(hx0 + j, 16 - i, null);
      cv.set(hx1 - j, 16 - i, null);
    }
  if (look.face === "oval") cv.px([[hx0 + 2, 16], [hx1 - 2, 16], [hx0, 14], [hx1, 14]], null);

  // 6 · Face: eyes on rows 12–13 (x 11–12 and 19–20) like every built-in sprite.
  const cheek = shade(skin, -26);
  cv.px([[10, 14], [21, 14]], cheek);
  const shine: RGB = [251, 231, 160];
  const eyePx: Record<AvatarLook["eyes"], [number, number][]> = {
    dot: [[11, 12], [12, 12], [11, 13]],
    wide: [[11, 11], [12, 11], [11, 12], [12, 12], [11, 13]],
    sleepy: [[11, 13], [12, 13]],
    sharp: [[11, 12], [12, 12], [12, 13]],
  };
  for (const [x, y] of eyePx[look.eyes]) {
    cv.set(x, y, eye);
    cv.set(x + 8, y, eye);
  }
  if (look.eyes === "dot" || look.eyes === "wide") cv.px([[12, 13], [20, 13]], shine);
  if (look.eyes === "sharp") cv.px([[11, 13], [19, 13]], shine);
  // Brows are a lighter tone than the eyes so they never read as part of them.
  const brow = lum(hair) < 90 ? shade(hair, 70) : shade(hair, -20);
  if (look.brows === "soft") cv.px([[11, 10], [12, 10], [19, 10], [20, 10]], brow);
  if (look.brows === "straight") cv.px([[10, 10], [11, 10], [12, 10], [19, 10], [20, 10], [21, 10]], brow);
  if (look.brows === "arched") cv.px([[10, 11], [11, 10], [12, 10], [19, 10], [20, 10], [21, 11]], brow);
  const lip = shade(skin, -70);
  if (look.mouth === "smile") cv.px([[15, 15], [16, 15]], [196, 96, 88]);
  if (look.mouth === "flat") cv.px([[15, 15], [16, 15]], lip);
  if (look.mouth === "open") cv.px([[15, 15], [16, 15], [15, 16], [16, 16]], [120, 48, 52]);
  if (look.mouth === "smirk") cv.px([[16, 15], [17, 15], [15, 15]], lip);

  // 7 · Front hair (on top of the forehead).
  if (look.hairFront !== "bald") {
    cv.block(hx0, 3, hx1, 7, hair, false);
    cv.block(hx0 + 1, 2, hx1 - 1, 2, hair, false);
    cv.px([[hx0 + 2, 3], [hx0 + 3, 3], [hx0 + 4, 3]], shade(hair, 36));
    // Shaded outer lock and a short stepped highlight, below the silhouette,
    // never on the eyes or the animation landmarks.
    cv.block(hx1 - 1, 4, hx1, 7, hairDark, false);
    cv.px([[hx0 + 1, 5], [hx0 + 2, 4], [hx0 + 3, 4]], shade(hair, 19));
  } else cv.block(hx0 + 1, 4, hx1 - 1, 4, skin, false);
  if (look.hairFront === "fringe") {
    cv.block(hx0, 8, hx1, 8, hair, false);
    cv.px([[hx0 + 1, 9], [hx0 + 4, 9], [hx0 + 7, 9], [hx0 + 10, 9]], hair);
    cv.block(hx0, 8, hx0, 13, hair, false);
    cv.block(hx1, 8, hx1, 13, hairDark, false);
  }
  if (look.hairFront === "side") {
    cv.block(hx0, 8, hx0 + 8, 8, hair, false);
    cv.block(hx0, 9, hx0 + 4, 9, hair, false);
    cv.block(hx0, 8, hx0, 12, hair, false);
  }
  if (look.hairFront === "curtain") {
    cv.block(hx0, 8, 14, 8, hair, false);
    cv.block(17, 8, hx1, 8, hair, false);
    cv.block(hx0, 8, hx0, 15, hair, false);
    cv.block(hx1, 8, hx1, 15, hairDark, false);
    cv.px([[hx0 + 1, 9], [hx1 - 1, 9]], hair);
  }
  if (look.hairFront === "parted") {
    cv.block(hx0, 8, 14, 8, hair, false);
    cv.block(17, 8, hx1, 8, hair, false);
    cv.px([[15, 3], [15, 4], [15, 5], [15, 6], [15, 7]], hairDark);
    cv.block(hx0, 8, hx0, 12, hair, false);
    cv.block(hx1, 8, hx1, 12, hairDark, false);
  }
  if (look.hairFront === "swept") {
    // A long bang swept to one side: it stops above the eyes so they stay visible.
    cv.block(hx0, 8, hx1, 8, hair, false);
    cv.block(hx0 + 4, 9, hx1, 9, hair, false);
    cv.block(hx0 + 9, 10, hx1, 10, hair, false);
    cv.block(hx1, 8, hx1, 13, hairDark, false);
  }
  if (look.hairFront === "messy") {
    cv.block(hx0, 8, hx1, 8, hair, false);
    cv.px([[hx0 - 1, 4], [hx0 + 3, 1], [hx0 + 9, 1], [hx1 + 1, 5], [hx0 + 2, 9], [hx0 + 5, 9], [hx0 + 9, 9], [hx1 - 1, 9]], hair);
    cv.block(hx0, 8, hx0, 11, hair, false);
  }
  if (look.hairFront === "spiky") {
    cv.block(hx0, 8, hx1, 8, hair, false);
    cv.px([[hx0 + 1, 1], [hx0 + 4, 0], [hx0 + 4, 1], [hx0 + 8, 1], [hx1 - 2, 1], [hx0 + 2, 9], [hx0 + 6, 9], [hx1 - 2, 9]], hair);
  }

  // 8 · Glasses, hats, small jewellery. Frames are light metal so the eyes stay readable (and blink).
  if (look.glasses === "round" || look.glasses === "square") {
    const metal: RGB = look.glasses === "round" ? [196, 204, 220] : [216, 176, 80];
    for (const ox of [0, 8]) {
      cv.px([[10 + ox, 11], [13 + ox, 11], [10 + ox, 13], [13 + ox, 13]], metal);
      if (look.glasses === "square") cv.px([[10 + ox, 12], [13 + ox, 12]], metal);
    }
    cv.px([[14, 12], [15, 12], [16, 12], [17, 12]], metal);
  }
  if (look.glasses === "shades") cv.block(10, 11, 21, 13, [40, 36, 52], false);
  if (look.hat === "beret") {
    cv.block(hx0 - 1, 2, hx1, 5, hat);
    cv.px([[16, 1]], hat);
  }
  if (look.hat === "cap") {
    cv.block(hx0, 2, hx1, 6, hat);
    cv.block(hx0 - 3, 7, hx0 + 6, 7, shade(hat, -26), false);
  }
  if (look.hat === "straw") {
    const straw: RGB = [226, 192, 112];
    cv.block(hx0 - 3, 6, hx1 + 3, 7, shade(straw, -18), false);
    cv.block(11, 2, 20, 5, straw);
    cv.block(11, 5, 20, 5, hat, false);
  }
  if (look.hat === "beanie") {
    cv.block(hx0, 1, hx1, 6, hat);
    cv.block(hx0, 6, hx1, 7, shade(hat, -24), false);
    cv.px([[15, 0], [16, 0]], accent);
  }
  if (look.hat === "witch") {
    cv.block(hx0 - 3, 6, hx1 + 3, 7, shade(hat, -20), false);
    cv.block(12, 3, 19, 5, hat);
    cv.block(14, 1, 18, 2, hat);
    cv.px([[17, 0], [18, 0]], hat);
    cv.block(12, 5, 19, 5, accent, false);
  }
  if (look.hat === "bandana") {
    cv.block(hx0, 5, hx1, 6, hat);
    cv.px([[hx1 + 1, 6], [hx1 + 2, 7], [hx1 + 1, 7]], hat);
  }
  if (look.hat === "crown") {
    cv.block(11, 2, 20, 4, [240, 200, 80]);
    cv.px([[11, 1], [15, 0], [16, 0], [20, 1]], [240, 200, 80]);
    cv.px([[15, 3]], accent);
  }
  if (look.jewelry === "earrings") cv.px([[hx0 - 1, 14], [hx1 + 1, 14]], [240, 200, 80]);
  if (look.jewelry === "hairpin") cv.px([[19, 5], [20, 5], [20, 4]], accent);
  if (look.accessory === "flower") cv.px([[hx0, 4], [hx0 + 1, 3], [hx0 + 1, 5], [hx0 + 2, 4], [hx0 + 1, 4]], accent);
  if (look.accessory === "bow") {
    cv.block(18, 1, 20, 3, accent, false);
    cv.block(22, 1, 24, 3, accent, false);
    cv.px([[21, 2]], shade(accent, -40));
  }

  cv.outline();
  return { w: 32, h: 32, data: cv.data };
}

/**
 * Portrait (96×96): the head and shoulders of the same pixels, each art pixel
 * drawn as a 4×4 block, so the portrait always matches the sprite exactly.
 */
export function renderPortrait(look: AvatarLook): Pixels {
  const src = renderAvatar(look);
  const out = new Uint8ClampedArray(96 * 96 * 4);
  const ox = 4;
  const oy = 0;
  for (let y = 0; y < 96; y++)
    for (let x = 0; x < 96; x++) {
      const sx = ox + Math.floor(x / 4);
      const sy = oy + Math.floor(y / 4);
      const s = (sy * 32 + sx) * 4;
      out.set(src.data.subarray(s, s + 4), (y * 96 + x) * 4);
    }
  return { w: 96, h: 96, data: out };
}
