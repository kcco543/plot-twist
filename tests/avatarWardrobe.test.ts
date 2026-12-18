import { describe, it, expect } from "vitest";
import { DEFAULT_AVATAR, renderAvatar, normalizeAvatar } from "@/lib/avatar/layers";
import { applyWardrobe, chooseAvatarPart, WARDROBE } from "@/lib/avatar/wardrobe";
import { analyzeSprite } from "@/lib/sprites/frames";

describe("curated wardrobe", () => {
  it("changes clothing but preserves identity and yields distinct animated sprites", () => {
    const person = { ...DEFAULT_AVATAR, hairFront: "curtain" as const, hairBack: "long" as const, skin: "#8a5640", eyeColor: "#24573a" };
    const results = new Set<string>();
    for (const preset of WARDROBE) {
      const next = applyWardrobe(person, preset.id);
      for (const k of ["v", "body", "face", "eyes", "brows", "mouth", "skin", "eyeColor", "hairFront", "hairBack", "hairColor"] as const) expect(next[k]).toBe(person[k]);
      expect(normalizeAvatar(next)).toEqual(next);
      const pixels = renderAvatar(next);
      expect(analyzeSprite(pixels).eyes).not.toBeNull();
      results.add(pixels.data.join());
    }
    expect(results.size).toBe(WARDROBE.length);
    expect(person.dress).toBe("none");
  });
  it("choosing separates reveals them without removing unrelated layers", () => {
    const robe = applyWardrobe(DEFAULT_AVATAR, "moon");
    expect(robe.dress).toBe("robe");
    const top = chooseAvatarPart(robe, "top", "collar");
    expect(top.top).toBe("collar");
    expect(top.dress).toBe("none");
    expect(top.hairFront).toBe(robe.hairFront);
    expect(chooseAvatarPart(robe, "bottom", "skirt").dress).toBe("none");
    expect(chooseAvatarPart(robe, "hairBack", "braid").dress).toBe("robe");
  });
});
