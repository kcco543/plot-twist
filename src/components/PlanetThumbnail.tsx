"use client";
import { useEffect,useRef } from "react";
import { makePlanetRenderer,type PlanetTheme } from "@/lib/planet/renderer";
export function PlanetThumbnail({theme,seed,yaw=0}:{theme:PlanetTheme;seed:string;yaw?:number}){
 const canvas=useRef<HTMLCanvasElement>(null);
 const draw=useRef<ReturnType<typeof makePlanetRenderer>|null>(null);
 const currentYaw=useRef(yaw);currentYaw.current=yaw;
 useEffect(()=>{
   const ctx=canvas.current?.getContext("2d");
   if(ctx){draw.current=makePlanetRenderer(ctx,640,{theme,seed,detail:3});draw.current({yaw:.02+currentYaw.current,pitch:-.10});}
 },[theme,seed]);
 useEffect(()=>{draw.current?.({yaw:.02+yaw,pitch:-.10});},[yaw]);
 return <canvas ref={canvas} width={640} height={640} aria-hidden="true"/>;
}
