import { describe, expect, it } from "vitest";
import { project, rotatePoint, makePlanetRenderer, buildPlanetMesh, fitPlanetRadius } from "../src/lib/planet/renderer";
describe("Low-poly Living Planet", () => {
  it("projects a point behind the planet after a half turn", () => {
    expect(project(0,0,{yaw:0,pitch:0})).toEqual({x:0,y:0,z:1});
    expect(project(0,0,{yaw:Math.PI,pitch:0}).z).toBeCloseTo(-1);
    expect(project(0,0,{yaw:Math.PI/2,pitch:0}).x).toBeCloseTo(1);
  });
  it("preserves unit-sphere length through yaw and pitch", () => {
    const p=rotatePoint(0,0,1,{yaw:.8,pitch:-.6});
    expect(Math.hypot(p.x,p.y,p.z)).toBeCloseTo(1);
  });
  it("generates a stable seed, actual extruded props and different world palettes", () => {
    const a=buildPlanetMesh({seed:"alpha"});
    expect(a).toEqual(buildPlanetMesh({seed:"alpha"}));
    expect(a.filter(f=>f.shell)).toHaveLength(1280);
    expect(a.some(f=>!f.shell && Math.hypot(f.a.x,f.a.y,f.a.z)>1.1)).toBe(true);
    expect(a).not.toEqual(buildPlanetMesh({seed:"beta"}));
    expect(a).not.toEqual(buildPlanetMesh({seed:"alpha",theme:"otherworld"}));
  });
  it("builds distinct landmark geometry for each world and keeps it within the render frame", () => {
    const themes = ["western-fantasy","modern","ancient-china","otherworld"] as const;
    const counts = themes.map(theme=>buildPlanetMesh({theme,seed:theme}).filter(f=>!f.shell).length);
    expect(new Set(counts).size).toBe(themes.length);
    for (const theme of themes) {
      const mesh=buildPlanetMesh({theme,seed:theme});
      const height=Math.max(...mesh.flatMap(f=>[f.a,f.b,f.c]).map(p=>Math.hypot(p.x,p.y,p.z)));
      expect(height).toBeGreaterThan(1.25);
      expect(height*fitPlanetRadius(mesh,theme)).toBeLessThan(.5);
    }
  });
  it("renders finite triangular coordinates and changes them on rotation", () => {
    const points:number[][]=[];
    let fills=0;
    const ctx={clearRect(){points.length=0;fills=0;},beginPath(){},moveTo(x:number,y:number){points.push([x,y]);},lineTo(x:number,y:number){points.push([x,y]);},closePath(){},fill(){fills++;},stroke(){}};
    const draw=makePlanetRenderer(ctx as unknown as CanvasRenderingContext2D,416);
    draw({yaw:0,pitch:0});
    expect(fills).toBeGreaterThan(500);
    expect(points.every(p=>p.every(Number.isFinite))).toBe(true);
    expect(points.every(p=>p.every(v=>v>=0&&v<=416))).toBe(true);
    const before=points.map(p=>[...p]);
    draw({yaw:1.5,pitch:.2});
    expect(points).not.toEqual(before);
  });
});
