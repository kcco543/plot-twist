import { describe, expect, it } from "vitest";
import { advanceOrbit, ORBIT_PERIOD_MS, galaxySlot, wrapYaw, clampFloat } from "../src/lib/planet/galaxy";
describe("homepage galaxy",()=>{
  it("starts with four unique world positions outside the center",()=>{
    const slots=Array.from({length:4},(_,i)=>galaxySlot(i,0));
    expect(new Set(slots.map(p=>p.x+":"+p.y)).size).toBe(4);
    for(const p of slots)expect(Math.hypot(p.x-50,p.y-50)).toBeGreaterThan(34);
  });
  it("rotates every planet and returns to the same arrangement after one orbit",()=>{
    for(let i=0;i<4;i++){
      const start=galaxySlot(i,0),turned=galaxySlot(i,.8),full=galaxySlot(i,Math.PI*2);
      expect(turned.x).not.toBeCloseTo(start.x);
      expect(full.x).toBeCloseTo(start.x);expect(full.y).toBeCloseTo(start.y);
    }
  });
  it("advances at a steady slow pace without jumping after being suspended",()=>{
    let phase=0;
    for(let elapsed=0;elapsed<ORBIT_PERIOD_MS;elapsed+=100)phase=advanceOrbit(phase,100);
    expect(phase).toBeCloseTo(0,8);
    expect(advanceOrbit(0,0)).toBe(0);
    expect(advanceOrbit(0,20_000)).toBeCloseTo(advanceOrbit(0,100));
    expect(galaxySlot(0,advanceOrbit(0,100)).x).not.toEqual(galaxySlot(0,0).x);
  });
  it("keeps the orbit and floating drops in bounds",()=>{
    for(let i=0;i<100;i++){
      const p=galaxySlot(i%4,i*.2);
      expect(p.x).toBeGreaterThanOrEqual(14);expect(p.x).toBeLessThanOrEqual(86);
      expect(p.y).toBeGreaterThanOrEqual(15);expect(p.y).toBeLessThanOrEqual(85);
      expect(wrapYaw(i)).toBeLessThanOrEqual(Math.PI);
    }
    expect(clampFloat(-8,0,100)).toBe(0);expect(clampFloat(130,0,100)).toBe(100);
  });
});
