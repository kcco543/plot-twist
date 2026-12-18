import { describe, expect, it } from "vitest";
import { AVATAR_COLORS, AVATAR_OPTIONS, DEFAULT_AVATAR, fromLegacyLook, normalizeAvatar, randomAvatar, renderAvatar, renderPortrait, type AvatarPart } from "@/lib/avatar/layers";
import { analyzeSprite, makeFrame } from "@/lib/sprites/frames";
import { normalizeCharacter } from "@/lib/character/model";

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const alphaOK = (d: Uint8ClampedArray) => {
  for (let i = 3; i < d.length; i += 4) if (d[i] !== 0 && d[i] !== 255) return false;
  return true;
};

describe("layered avatars", () => {
  it("renders every option of every layer on one 32×32 grid with no half-transparent pixels", () => {
    for (const part of Object.keys(AVATAR_OPTIONS) as AvatarPart[])
      for (const value of AVATAR_OPTIONS[part]) {
        const px = renderAvatar({ ...DEFAULT_AVATAR, [part]: value });
        expect(px.data.length).toBe(32 * 32 * 4);
        expect(alphaOK(px.data), `${part}=${value}`).toBe(true);
      }
  });

  it("different choices give different pictures (layers are independent)", () => {
    const base = renderAvatar(DEFAULT_AVATAR).data.join();
    for (const part of ["hairFront", "hairBack", "eyes", "hat", "coat", "dress", "glasses", "accessory"] as AvatarPart[]) {
      const other = AVATAR_OPTIONS[part].find((v) => v !== DEFAULT_AVATAR[part])!;
      expect(renderAvatar({ ...DEFAULT_AVATAR, [part]: other }).data.join(), part).not.toBe(base);
    }
  });

  it("puts the face where the animation frames expect it, so designed avatars blink and blush", () => {
    for (let i = 0; i < 120; i++) {
      const look = { ...randomAvatar(seeded(i + 1)), glasses: "none" as const };
      const px = renderAvatar(look);
      const face = analyzeSprite(px);
      expect(face.eyes, JSON.stringify(look)).not.toBeNull();
      expect(face.eyes!.left.y1).toBe(13);
      expect(makeFrame(px, face, ["blink", "blush"]).data.join()).not.toBe(px.data.join());
    }
  });

  it("every single option keeps the eyes findable (blink) on the default avatar and on 3 skin tones", () => {
    const skins = [AVATAR_COLORS.skin[0], AVATAR_COLORS.skin[2], AVATAR_COLORS.skin[AVATAR_COLORS.skin.length - 1]];
    for (const part of Object.keys(AVATAR_OPTIONS) as AvatarPart[]) {
      if (part === "glasses") continue; // shades hide the eyes on purpose
      for (const value of AVATAR_OPTIONS[part]) {
        for (const skin of skins) {
          const look = { ...DEFAULT_AVATAR, skin, [part]: value };
          const px = renderAvatar(look);
          const face = analyzeSprite(px);
          expect(face.eyes, `${part}=${value} skin=${skin}`).not.toBeNull();
          expect(face.eyes!.left.y1, `${part}=${value}`).toBe(13);
          // Sleepy eyes are already a closed line, so only check that a blink changes the others.
          if (look.eyes !== "sleepy") expect(makeFrame(px, face, ["blink"]).data.join(), `${part}=${value}`).not.toBe(px.data.join());
        }
      }
    }
  });

  it("the portrait is the sprite's head, pixel for pixel", () => {
    const sprite = renderAvatar(DEFAULT_AVATAR);
    const portrait = renderPortrait(DEFAULT_AVATAR);
    expect(portrait.w).toBe(96);
    const at = (d: Uint8ClampedArray, w: number, x: number, y: number) => [...d.subarray((y * w + x) * 4, (y * w + x) * 4 + 4)].join();
    expect(at(portrait.data, 96, 4 * 8 + 1, 4 * 12 + 2)).toBe(at(sprite.data, 32, 12, 12));
  });

  it("reads old, partial or broken recipes without throwing and without inventing data", () => {
    expect(normalizeAvatar(null)).toBeNull();
    expect(normalizeAvatar("nope")).toBeNull();
    const partial = normalizeAvatar({ hairFront: "spiky", skin: "#AABBCC", hat: "jetpack", eyeColor: "red" })!;
    expect(partial.hairFront).toBe("spiky");
    expect(partial.skin).toBe("#aabbcc");
    expect(partial.hat).toBe(DEFAULT_AVATAR.hat);
    expect(partial.eyeColor).toBe(DEFAULT_AVATAR.eyeColor);
  });

  it("carries a look from the old dress-up panel across", () => {
    const look = fromLegacyLook({ hair: "bun", outfit: "dress", accessory: "glasses", hairColor: "#a56c9b", clothColor: "#c96776", skin: "#86533f" });
    expect(look.hairBack).toBe("buns");
    expect(look.dress).toBe("simple");
    expect(look.glasses).toBe("round");
    expect(look.dressColor).toBe("#c96776");
  });

  it("random avatars use only listed options and colours", () => {
    const r = randomAvatar(seeded(7));
    for (const part of Object.keys(AVATAR_OPTIONS) as AvatarPart[]) expect(AVATAR_OPTIONS[part]).toContain(r[part] as never);
    expect(AVATAR_COLORS.skin).toContain(r.skin as never);
  });

  it("an older save without avatar data loads unchanged, and a saved recipe survives loading", () => {
    const old = { id: "c1", name: "Ada", art: { assetId: "a", sprite: "data:image/png;base64,x", portrait: "data:image/png;base64,y", source: "ai" } };
    const loaded = normalizeCharacter(old);
    expect(loaded.art).toEqual(old.art);
    const withAvatar = normalizeCharacter({ ...old, art: { ...old.art, source: "edited", avatar: { ...DEFAULT_AVATAR, hat: "crown" } } });
    expect((withAvatar.art as { avatar?: { hat: string } }).avatar?.hat).toBe("crown");
  });
});
