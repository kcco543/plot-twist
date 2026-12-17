import { describe, expect, it } from "vitest";
import { ACCESSORIES, DEFAULT_LOOK, HAIR, OUTFITS, drawLook } from "@/lib/sprites/dressUp";

describe("dress-up pixel artwork", () => {
  const render = (look = DEFAULT_LOOK) => {
    const calls: unknown[][] = [];
    const ctx = { fillStyle: "", clearRect() {}, fillRect(x: number, y: number, w: number, h: number) {
      expect(x).toBeGreaterThanOrEqual(0); expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(32); expect(y + h).toBeLessThanOrEqual(32);
      calls.push([x,y,w,h,this.fillStyle]);
    } };
    drawLook(ctx as unknown as CanvasRenderingContext2D, look);
    return JSON.stringify(calls);
  };
  it("draws distinct designs for all hair, outfit and accessory choices within the 32px sprite", () => {
    expect(new Set(HAIR.map(hair => render({...DEFAULT_LOOK,hair}))).size).toBe(HAIR.length);
    expect(new Set(OUTFITS.map(outfit => render({...DEFAULT_LOOK,outfit}))).size).toBe(OUTFITS.length);
    expect(new Set(ACCESSORIES.map(accessory => render({...DEFAULT_LOOK,accessory}))).size).toBe(ACCESSORIES.length);
  });
});
