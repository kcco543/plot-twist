import { describe, expect, it } from "vitest";
import { project, rotatePoint, makePlanetRenderer } from "../src/lib/planet/renderer";
describe("Living Planet", () => {
  it("projects the same world coordinate behind the planet after a half turn", () => {
    expect(project(0,0,{yaw:0,pitch:0})).toEqual({x:0,y:0,z:1});
    expect(project(0,0,{yaw:Math.PI,pitch:0}).z).toBeCloseTo(-1);
    expect(project(0,0,{yaw:Math.PI/2,pitch:0}).x).toBeCloseTo(1);
  });
  it("preserves unit-sphere length through yaw and pitch", () => {
    const p=rotatePoint(0,0,1,{yaw:.8,pitch:-.6});
    expect(Math.hypot(p.x,p.y,p.z)).toBeCloseTo(1);
  });
  it("renders opaque center and transparent corner, and changes texture on rotation", () => {
    const n=48;
    const image={data:new Uint8ClampedArray(n*n*4)};
    const ctx={createImageData:()=>image,putImageData:()=>{}};
    const draw=makePlanetRenderer(ctx as unknown as CanvasRenderingContext2D,n);
    draw({yaw:0,pitch:0});
    const o=((n/2)*n+n/2)*4;
    expect(image.data[3]).toBe(0);
    expect(image.data[o+3]).toBe(255);
    const before=Array.from(image.data);
    draw({yaw:1.5,pitch:.2});
    expect(Array.from(image.data)).not.toEqual(before);
  });
});
