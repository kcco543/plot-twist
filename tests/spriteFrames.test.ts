import { describe, expect, it } from "vitest";
import { CLIPS, FRAME_EDITS, analyzeSprite, makeFrame, type Pixels } from "@/lib/sprites/frames";

// Built-in sprite 01 (Tobi), one letter per palette colour, "." = transparent.
const ROWS = `................................
................................
............AAAAAAAA............
..........AAAAAAAAAAAA..........
.........AAABBCCCCCCAAA.........
........AABBCCCCCCCCCCAA........
.......AABCCCCCCCCCCCCDAA.......
.......AACCCCCCCCCCCCCDAA.......
......AACCCCCCCCCCCCCCCDAA......
......AACCCDCCCCCDCCCCDDAA......
......AACCDEEDCCDEEEEDDDAA......
......AACDEEEEEEEEEEEEDDAA......
......AADEEAAEEEEEEAAEEDAA......
......AADEEAFEEEEEEAFEEDAA......
......AADEGGEEEGGEEEGGEDAA......
.......AAEEEEEEEEEEEEEGAA.......
........AAGGEEEEEEEEGGAA........
.........AAAHHHHHHHHAAA.........
........AAHHIHHHHHHHHHAA........
.......AAJJKKIHHHHHKJJLAA.......
......AAMJJJJKIHHHLJJJLLAA......
......AAMJJJJJKIHLJJJJLLAA......
......AAEAJJJJJJIJJJJLAEAA......
......AAGGIIIIIINIIIIIGGAA......
.......AAAAAJJJJJJJJLAAAAA......
........AAAAOOOOOOOOPAAAA.......
..........AAOOOPPOOOPAA.........
..........AAOOPAAOOOPAA.........
..........AAIIQAAAIIQAA.........
.........AAIIIQAAAIIIQAA........
..........AAAAAA.AAAAAA.........
...........AAAA...AAAA..........`.split("\n");
const PAL: Record<string, string> = { A: "#24180f", B: "#c0683a", C: "#8a3f22", D: "#4a2418", E: "#ffd2b5", F: "#fbe7a0", G: "#d9937e", H: "#c49a34", I: "#4d3024", J: "#2f7466", K: "#8a6420", L: "#1f4a44", M: "#4fa08a", N: "#d08a2a", O: "#5c4232", P: "#3b2a20", Q: "#2f1f19" };

function sprite(): Pixels {
  const data = new Uint8ClampedArray(32 * 32 * 4);
  ROWS.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === ".") return;
      const hex = PAL[ch];
      const o = (y * 32 + x) * 4;
      data.set([parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255], o);
    }),
  );
  return { w: 32, h: 32, data };
}
const at = (px: Pixels, x: number, y: number) => {
  const o = (y * 32 + x) * 4;
  return px.data[o + 3] ? "#" + [0, 1, 2].map((i) => px.data[o + i].toString(16).padStart(2, "0")).join("") : null;
};

describe("sprite frames", () => {
  const px = sprite();
  const face = analyzeSprite(px);

  it("finds the face on a built-in sprite", () => {
    expect(face.skin).toEqual([255, 210, 181]);
    expect(face.eyes?.left).toEqual({ x0: 11, y0: 12, x1: 12, y1: 13 });
    expect(face.eyes?.right).toEqual({ x0: 19, y0: 12, x1: 20, y1: 13 });
    expect(face.mouth).toEqual({ x0: 15, y0: 14, x1: 16, y1: 14 });
    expect(face.hair).toEqual([138, 63, 34]);
  });

  it("blinks by closing both eyes into a line", () => {
    const f = makeFrame(px, face, ["blink"]);
    expect(at(f, 11, 12)).toBe("#ffd2b5");
    expect(at(f, 11, 13)).toBe("#24180f");
    expect(at(f, 20, 12)).toBe("#ffd2b5");
  });

  it("blushes on the cheeks and turns the face away for the back view", () => {
    expect(at(makeFrame(px, face, ["blush"]), 10, 14)).toBe("#ef7080");
    const back = makeFrame(px, face, ["back"]);
    expect(at(back, 15, 12)).toBe("#8a3f22");
    expect(at(back, 11, 12)).toBe("#8a3f22");
  });

  it("never changes the original pixels and keeps every frame on the 32×32 grid", () => {
    const before = new Uint8ClampedArray(px.data);
    for (const e of FRAME_EDITS) {
      const f = makeFrame(px, face, [e]);
      expect(f.data.length).toBe(32 * 32 * 4);
      // Fully opaque or fully transparent: no anti-aliased pixels.
      for (let i = 3; i < f.data.length; i += 4) expect([0, 255]).toContain(f.data[i]);
    }
    expect(px.data).toEqual(before);
  });

  it("still makes body frames for a sprite with no face", () => {
    const blob: Pixels = { w: 32, h: 32, data: new Uint8ClampedArray(32 * 32 * 4) };
    for (let y = 8; y < 31; y++) for (let x = 10; x < 22; x++) blob.data.set([40, 40, 40, 255], (y * 32 + x) * 4);
    const m = analyzeSprite(blob);
    expect(m.eyes).toBeNull();
    expect(makeFrame(blob, m, ["crouch"]).data).not.toEqual(blob.data);
  });

  it("every clip only uses known edits", () => {
    for (const clip of Object.values(CLIPS)) for (const step of clip) for (const e of step.edits) expect(FRAME_EDITS).toContain(e);
  });
});
