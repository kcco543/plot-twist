import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { LICENSED_PRESETS, LICENSED_ATLAS, DIRECTION_COLUMN, movementDirection, getLicensedPreset } from "@/lib/sprites/licensedPresets";
function dims(png: Buffer) {
  expect(png.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
  return [png.readUInt32BE(16),png.readUInt32BE(20)];
}
describe("licensed sprite presets", () => {
  it("provides eight unique localized presets and matches the atlas and game sprite dimensions", () => {
    expect(LICENSED_PRESETS).toHaveLength(8);
    expect(new Set(LICENSED_PRESETS.map(p=>p.id)).size).toBe(8);
    expect(dims(readFileSync("public"+LICENSED_ATLAS))).toEqual([128,128*LICENSED_PRESETS.length]);
    for (const [i,p] of LICENSED_PRESETS.entries()) {
      expect(p.row).toBe(i);
      expect(p.name.en).toBeTruthy(); expect(p.name["zh-CN"]).toBeTruthy();
      expect(dims(Buffer.from(p.sprite.split(",")[1],"base64"))).toEqual([32,32]);
      expect(dims(Buffer.from(p.portrait.split(",")[1],"base64"))).toEqual([96,96]);
      expect(getLicensedPreset(p.id)).toBe(p);
    }
    expect(getLicensedPreset("../unknown")).toBeUndefined();
  });
  it("maps actual movement to the original sheet direction columns", () => {
    expect(DIRECTION_COLUMN[movementDirection(0,2)]).toBe(0);
    expect(DIRECTION_COLUMN[movementDirection(1,-3)]).toBe(1);
    expect(DIRECTION_COLUMN[movementDirection(-3,1)]).toBe(2);
    expect(DIRECTION_COLUMN[movementDirection(4,1)]).toBe(3);
  });
});
