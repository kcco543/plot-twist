import { describe, expect, it } from "vitest";
import { actorBounds, PAPER_CANVAS, paperScale, projectPaper } from "../src/lib/avatar/stageGeometry";
import { hitCharacter } from "../src/lib/talk/drag";

const room = {width:320,height:192};
describe("paper avatar stage calibration", () => {
  it("uses one ground anchor, with the nearer edge of the floor lower on screen", () => {
    for(const direction of [-1,1]){
      const origin=projectPaper([0,0,0],direction);
      expect(origin[0]/640*PAPER_CANVAS.size).toBe(PAPER_CANVAS.size/2);
      expect(origin[1]/640*PAPER_CANVAS.size).toBe(PAPER_CANVAS.foot);
      expect(projectPaper([0,0,1],direction)[1]).toBeGreaterThan(origin[1]);
      expect(projectPaper([0,2,0],direction)[1]).toBeLessThan(origin[1]);
      expect(projectPaper([0,0,1],direction)[2]).toBeGreaterThan(origin[2]);
    }
  });
  it("keeps a taller standing silhouette and a lower sitting silhouette, growing towards the foreground", () => {
    const a={id:"a",x:130,y:170};
    const standing=actorBounds(undefined,a,room);
    const seated=actorBounds(undefined,{...a,pose:"sit"},room);
    expect(standing.top).toBeGreaterThan(50);
    expect(seated.top).toBeLessThan(standing.top);
    expect(paperScale(room,180)).toBeGreaterThan(paperScale(room,140));
    expect(paperScale({width:640,height:480},180)).toBe(0.65);
    expect(hitCharacter([a],{x:130,y:125},null,"mouse",()=>standing)).toBe("a");
    expect(hitCharacter([a],{x:130,y:113},null,"mouse",()=>standing)).toBeNull();
  });
});
