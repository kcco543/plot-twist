"use client";
import { useEffect,useRef } from "react";
import { makePlanetRenderer,type PlanetTheme } from "@/lib/planet/renderer";
export function PlanetThumbnail({theme,seed}:{theme:PlanetTheme;seed:string}){
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
   const ctx=canvas.current?.getContext("2d");
   if(ctx)makePlanetRenderer(ctx,640,{theme,seed,detail:3})({yaw:.02,pitch:-.10});
 },[theme,seed]);
 return <canvas ref={canvas} width={640} height={640} aria-hidden="true"/>;
}
