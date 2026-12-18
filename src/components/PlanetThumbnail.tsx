"use client";
import { useEffect,useRef } from "react";
import { makePlanetRenderer,type PlanetTheme } from "@/lib/planet/renderer";
export function PlanetThumbnail({theme,seed}:{theme:PlanetTheme;seed:string}){
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
   const ctx=canvas.current?.getContext("2d");
   if(ctx)makePlanetRenderer(ctx,320,{theme,seed,detail:2})({yaw:.25,pitch:-.12});
 },[theme,seed]);
 return <canvas ref={canvas} width={320} height={320} aria-hidden="true"/>;
}
