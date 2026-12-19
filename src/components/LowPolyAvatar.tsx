"use client";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import type { LiveSpriteHandle } from "./LiveSprite";
import type { AvatarLook } from "@/lib/avatar/layers";

type Vec = [number, number, number];
type Face = { points: Vec[]; color: string; depth: number };
/** Original little faceted model, projected from an elevated three-quarter view. */
export function LowPolyAvatar({ look, reducedMotion = false, walking = true, facing = 1, stage = false, speaking = false, emotion, animationRef }: { look: AvatarLook; reducedMotion?: boolean; walking?: boolean; facing?: number; stage?: boolean; speaking?: boolean; emotion?: string; animationRef?: Ref<LiveSpriteHandle> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [gesture,setGesture]=useState(false);
  const timeout=useRef<ReturnType<typeof setTimeout> | null>(null);
  useImperativeHandle(animationRef,()=>({play: async ()=>{setGesture(true);if(timeout.current)clearTimeout(timeout.current);timeout.current=setTimeout(()=>setGesture(false),700);}}),[]);
  useEffect(()=>()=>{if(timeout.current)clearTimeout(timeout.current)},[]);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    let frame = 0,last = -1000;
    const scale=stage?.30:1;
    ctx.setTransform(scale,0,0,scale,0,0);
    const render = (now: number) => {
      if(stage && now-last<65){frame=requestAnimationFrame(render);return;}
      last=now;
      const t = reducedMotion || !(walking || gesture || speaking) ? 0 : now * .005;
      const swing = walking ? Math.sin(t)*.45 : 0;
      const bob = reducedMotion ? 0 : walking ? Math.abs(Math.sin(t))*.045 : gesture ? Math.abs(Math.sin(t))*.12 : 0;
      const faces: Face[] = [];
      const project = ([x,y,z]: Vec): Vec => [320 + (x*.84-z*.54)*166, 505-(y*.94+(x*.54+z*.84)*.34)*166, (x*.54+z*.84)*.94-y*.34];
      const box = (x:number,y:number,z:number,w:number,h:number,d:number,color:string,angle=0) => {
        const p: Vec[] = [];
        for (const yy of [-1,1]) for (const zz of [-1,1]) for (const xx of [-1,1]) {
          const dy=yy*h/2, dz=zz*d/2;
          p.push(project([x+xx*w/2,y+dy*Math.cos(angle)-dz*Math.sin(angle)+bob,z+dy*Math.sin(angle)+dz*Math.cos(angle)]));
        }
        const rgb = parseInt(color.slice(1),16);
        for (const [ids,shade] of [[[0,2,3,1],.72],[[4,5,7,6],1.10],[[0,1,5,4],.79],[[2,6,7,3],1],[[0,4,6,2],.86],[[1,3,7,5],.68]] as [number[],number][]) {
          const points=ids.map(i=>p[i]);
          const c=[rgb>>16,(rgb>>8)&255,rgb&255].map(v=>Math.min(255,Math.round(v*shade)));
          faces.push({points,color:`rgb(${c.join(",")})`,depth:points.reduce((a,v)=>a+v[2],0)/4});
        }
      };
      ctx.clearRect(0,0,640,640);
      ctx.fillStyle="#22261b20";ctx.beginPath();ctx.ellipse(320,506,110,27,0,0,Math.PI*2);ctx.fill();
      const width=look.body==="slim"?.48:look.body==="sturdy"?.66:.57;
      for (const s of [-1,1]) {
        const a=s*swing;
        box(s*.16,.31,Math.sin(a)*.22,.24,.57,.25,look.bottomColor,a);
        box(s*.16,.09,Math.sin(a)*.39+.07,.26,.17,.39,look.shoeColor,a*.3);
        box(s*(width/2+.12),1.03+(gesture && s===1?.15:0),Math.sin(-a)*.18,.19,.53,.22,look.topColor,gesture&&s===1 ? -1.2 : -a);
        box(s*(width/2+.12),.76,Math.sin(-a)*.30,.18,.18,.22,look.skin,-a);
      }
      const top = look.dress!=="none"?look.dressColor:look.coat!=="none"?look.coatColor:look.topColor;
      box(0,1.06,0,width,.65,.35,top);
      if(look.dress!=="none"||look.bottom.includes("skirt"))box(0,.65,0,width+.10,.40,.41,look.dress!=="none"?look.dressColor:look.bottomColor);
      box(0,1.43,0,.22,.16,.23,look.skin);
      if(look.hairBack!=="none")box(0,1.74,-.22,.69,look.hairBack==="long"||look.hairBack==="wavy"?.92:.64,.23,look.hairColor);
      box(0,1.78,0,.66,.61,.58,look.skin);
      if(look.hairFront!=="bald"){
        box(0,2.07,-.025,.70,.20,.64,look.hairColor);
        box(-.19,1.96,.25,.29,.19,.13,look.hairColor);
        if(look.hairFront==="spiky")box(-.12,2.20,-.04,.20,.17,.20,look.hairColor);
      }
      if(look.hat!=="none"){box(0,2.18,0,.82,.08,.78,look.hatColor);box(0,2.29,-.04,.60,.23,.55,look.hatColor);}
      for (const s of [-1,1])box(s*.14,1.77,.30,.063,.076,.025,look.eyeColor);
      box(0,1.62,.30,.09,speaking ? .03+Math.abs(Math.sin(t*2))*.07 : emotion==="surprised"?.09:.032,.024,"#8c4f40");
      faces.sort((a,b)=>a.depth-b.depth);
      for(const f of faces){ctx.beginPath();f.points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=f.color;ctx.fill();}
      if(!reducedMotion && (walking || speaking || gesture))frame=requestAnimationFrame(render);
    };
    render(0);
    return ()=>cancelAnimationFrame(frame);
  },[look,reducedMotion,walking,stage,speaking,emotion,gesture]);
  return <canvas ref={canvas} width={stage?192:640} height={stage?192:640} className={stage?"low-poly-avatar stage-poly-avatar":"low-poly-avatar"} style={stage?{transform:facing<0?"scaleX(-1)":undefined}:undefined} aria-hidden="true" />;
}
