import { describe, expect, it } from "vitest";
import { typeSphereUV } from "../src/lib/planet/typeSphere";

describe("typographic sphere projection", () => {
  it("maps the front, sides and poles to spherical texture coordinates", () => {
    expect(typeSphereUV(0,0,1,{yaw:0,pitch:0})).toEqual({u:.5,v:.5});
    expect(typeSphereUV(1,0,0,{yaw:0,pitch:0}).u).toBeCloseTo(.75);
    expect(typeSphereUV(0,1,0,{yaw:0,pitch:0}).v).toBeCloseTo(0);
    expect(typeSphereUV(0,-1,0,{yaw:0,pitch:0}).v).toBeCloseTo(1);
  });
  it("shifts longitude with rotation and wraps at the seam", () => {
    expect(typeSphereUV(0,0,1,{yaw:Math.PI/2,pitch:0}).u).toBeCloseTo(.25);
    expect(typeSphereUV(0,0,1,{yaw:Math.PI*2,pitch:0}).u).toBeCloseTo(.5);
  });
  it("changes latitude under vertical rotation", () => {
    expect(typeSphereUV(0,0,1,{yaw:0,pitch:Math.PI/6}).v).toBeCloseTo(1/3);
  });
});
