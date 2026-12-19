import { describe, expect, it } from "vitest";
import { environmentArt, characterArt } from "../src/assets/manifest";
import { paperLook, paperPerson, paperScene } from "../src/assets/paperArt";
import type { WorldId, EnvironmentTypeId } from "../src/lib/types";
const worlds:WorldId[]=["western-fantasy","modern","ancient-china","otherworld"];
const places:EnvironmentTypeId[]=["interior","street","wilderness","ruins","dreamscape"];
describe("paper diorama assets",()=>{
 it("ships all 20 original scenes with the existing navigation dimensions and smooth art",()=>{
   const srcs=new Set<string>();
   for(const w of worlds)for(const e of places){
     const a=environmentArt[w][e];
     expect(a).toMatchObject({width:320,height:192,smooth:true,placeholder:false});
     expect(a.src).toBe(paperScene(w,e));
     expect(decodeURIComponent(a.src)).toContain('viewBox="0 0 320 192"');
     expect(decodeURIComponent(a.src)).not.toMatch(/NaN|undefined|<script/);
     srcs.add(a.src);
   }
   expect(srcs.size).toBe(20);
 });
 it("provides six visually distinct default casts and smooth thumbnails",()=>{
   expect(new Set(characterArt.map(c=>c.sprite.src)).size).toBe(6);
   expect(characterArt.every(c=>c.sprite.smooth&&c.portrait.smooth)).toBe(true);
   expect(paperPerson(paperLook(-1))).toBe(paperPerson(paperLook(5)));
 });
});
