"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { makeTypeSphereRenderer } from "@/lib/planet/typeSphere";
import { makePlanetRenderer, project, PLANET_RADIUS, type Angle, type PlanetTheme } from "@/lib/planet/renderer";

const SIZE=416, RADIUS=SIZE*PLANET_RADIUS, CENTER=SIZE/2;
const PEOPLE=[
  {art:1,name:"Mira",lat:.32,lon:-.51,speed:.042},
  {art:2,name:"Wren",lat:-.21,lon:.4,speed:-.027},
  {art:0,name:"Tobi",lat:.67,lon:.30,speed:.052},
  {art:3,name:"",lat:-.58,lon:-.39,speed:.035},
  {art:4,name:"",lat:.10,lon:1.8,speed:-.04},
  {art:5,name:"",lat:.52,lon:-2.1,speed:.04},
];
type Hit={id:number;x:number;y:number;s:number};
/** Tiny shaded paper figures use the same visual vocabulary as the floating cast. */
function paperPerson(ctx:CanvasRenderingContext2D,x:number,y:number,size:number,person:number,step:number,waving:boolean){
  const shirts=["#c68462","#7295ad","#488781","#d6a05a","#ac91c2","#79975b"];
  const shirt=shirts[person%shirts.length];
  ctx.save();ctx.translate(x,y);ctx.scale(size/32,size/32);
  const poly=(fill:string,pts:number[][])=>{ctx.fillStyle=fill;ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fill();};
  poly("#493b31",[[-6,-11],[-1,-11],[-1,-1-step],[ -6,-1-step]]);
  poly("#6b503f",[[1,-11],[6,-11],[6,-1+step],[1,-1+step]]);
  poly(shirt,[[-7,-22],[5,-22],[7,-11],[-6,-10]]);
  poly("#25332f55",[[5,-22],[8,-20],[8,-12],[7,-11]]);
  poly("#d9a27e",[[-10,-21],[-7,-21],[-7,-12],[-10,-12]]);
  poly("#d9a27e",waving?[[6,-22],[9,-23],[12,-30],[9,-31],[5,-24]]:[[6,-21],[9,-21],[9,-12],[6,-12]]);
  poly("#f1c6a5",[[-7,-32],[5,-32],[6,-23],[-6,-23]]);
  poly("#bd896d",[[5,-32],[9,-29],[9,-23],[6,-23]]);
  poly(person%2?"#3d3631":"#83583e",[[-7,-32],[-2,-35],[9,-32],[9,-28],[4,-30],[-7,-29]]);
  ctx.fillStyle="#473b33";ctx.fillRect(-4,-28,1.5,1.5);ctx.fillRect(2,-28,1.5,1.5);
  ctx.restore();
}
export function LivingPlanet({onEnter,reducedMotion,entering,locale,theme="new",seed="living-planet",label,showCast=true,typographic=false,orbitYaw=0,onOrbitDelta}:{
  onEnter:()=>void;reducedMotion:boolean;entering:boolean;locale:string;theme?:PlanetTheme;seed?:string;label?:string;showCast?:boolean;typographic?:boolean;orbitYaw?:number;onOrbitDelta?:(delta:number)=>void;
}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const sharedYaw=useRef(orbitYaw);sharedYaw.current=orbitYaw;
  const angle=useRef<Angle>({yaw:typographic?Math.PI/2:0,pitch:typographic?-.17:0});
  const drag=useRef<{x:number;y:number;lastX:number;lastY:number;moved:boolean}|null>(null);
  const suppress=useRef(false),hits=useRef<Hit[]>([]),wave=useRef<{id:number;until:number}|null>(null);
  const [dragging,setDragging]=useState(false);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    const el=canvas.current,ctx=el?.getContext("2d");
    if(!el||!ctx)return;
    let alive=true,raf=0,last=0,time=0,previous=0;
    const resolution=Math.min(960,Math.max(640,Math.round(el.getBoundingClientRect().width*Math.min(window.devicePixelRatio||1,2))));
    el.width=el.height=resolution;
    const scale=resolution/SIZE;
    const drawPlanet=typographic?null:makePlanetRenderer(ctx,resolution,{theme,seed});
    let drawType:ReturnType<typeof makeTypeSphereRenderer>=null;
    let previousYaw=Number.NaN,previousPitch=Number.NaN;
    if(typographic){
      const mark=new Image();
      mark.onload=()=>{if(alive)drawType=makeTypeSphereRenderer(ctx,resolution,mark);};
      mark.src="/assets/ui/climate-type-texture.png";
    }

    const loop=(now:number)=>{
      if(!alive)return;
      raf=requestAnimationFrame(loop);
      if(now-last<1000/24||document.hidden)return;
      const dt=previous?Math.min(.08,(now-previous)/1000):0;previous=now;last=now;
      if(!reducedMotion&&!document.hidden) {
        time+=dt;
        if(!drag.current)angle.current.yaw+=dt*(typographic?.115:.075);
      }
      const view={...angle.current,yaw:angle.current.yaw+sharedYaw.current};
      if(typographic){
        if(!drawType)return;
        if(view.yaw!==previousYaw || view.pitch!==previousPitch){
          drawType(view);
          previousYaw=view.yaw;previousPitch=view.pitch;
        }
        if(!readyOnce){readyOnce=true;setReady(true);}
        return;
      }
      drawPlanet?.(view);
      const currentHits:Hit[]=[];
      const poses=(showCast?PEOPLE:[]).map((p,i)=>{
        const lat=p.lat+(reducedMotion?0:.07*Math.sin(time*.4+i));
        const lon=p.lon+time*p.speed;
        return {i,p,...project(lat,lon,view)};
      }).filter(p=>p.z>.13).sort((a,b)=>a.z-b.z);
      ctx.save();ctx.scale(scale,scale);ctx.imageSmoothingEnabled=true;
      for(const p of poses) {
        const x=CENTER+p.x*RADIUS*1.035,y=CENTER-p.y*RADIUS*1.035;
        const size=29+p.z*8, walking=!reducedMotion;
        const active=wave.current?.id===p.i&&wave.current.until>now;
        const step=Math.floor(time*6+p.i)%2;
        ctx.save();ctx.globalAlpha=Math.min(1,(p.z-.13)*5);
        ctx.fillStyle="rgba(31,48,54,.26)";
        ctx.beginPath();ctx.ellipse(x,y-2,size*.22,Math.max(2,size*.055*p.z),0,0,Math.PI*2);ctx.fill();
        // Billboards face the viewer, stand on the projected sphere and are hidden on the far side.
        const lift=active&&!reducedMotion?Math.abs(Math.sin(now/95))*7:walking&&step?1.5:0;
        paperPerson(ctx,x,y-lift,size,p.i,walking?step:0,!!active);
        if(active&&p.p.name) {
          ctx.font="bold 11px sans-serif";const w=ctx.measureText(p.p.name).width+12;
          ctx.fillStyle="#fffdf7";ctx.fillRect(x-w/2,y-size-18,w,15);
          ctx.fillStyle="#171b23";ctx.textAlign="center";ctx.fillText(p.p.name,x,y-size-7);
        }
        ctx.restore();currentHits.push({id:p.i,x,y:y-size/2,s:size});
      }
      ctx.restore();
      hits.current=currentHits;
      if(!readyOnce) {readyOnce=true;setReady(true);}
    };
    let readyOnce=false;
    raf=requestAnimationFrame(loop);
    return ()=>{alive=false;cancelAnimationFrame(raf);};
  },[reducedMotion,theme,seed,showCast,typographic]);
  const pointerDown=(e:PointerEvent<HTMLButtonElement>)=>{
    if(entering||e.button!==0)return;
    suppress.current=false;drag.current={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const pointerMove=(e:PointerEvent<HTMLButtonElement>)=>{
    const d=drag.current;if(!d)return;
    if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>6)d.moved=true;
    if(d.moved){setDragging(true);if(onOrbitDelta)onOrbitDelta((e.clientX-d.lastX)*.006);else angle.current.yaw+=(e.clientX-d.lastX)*.012;angle.current.pitch=Math.max(-1.2,Math.min(1.2,angle.current.pitch+(e.clientY-d.lastY)*.012));}
    d.lastX=e.clientX;d.lastY=e.clientY;
  };
  function end(){suppress.current=!!drag.current?.moved;drag.current=null;setDragging(false);}
  return <button type="button" className="planet-orb" data-typographic={typographic} data-ready={ready} data-dragging={dragging} disabled={entering}
    aria-label={label??(locale==="zh-CN"?"旋转星球；点击或按回车创造世界":"Rotate the planet; click or press Enter to create a world")}
    onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={end} onPointerCancel={()=>{end();suppress.current=true;}}
    onKeyDown={e=>{
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"||e.key==="ArrowUp"||e.key==="ArrowDown"){
        e.preventDefault();if(e.key==="ArrowLeft"||e.key==="ArrowRight"){const delta=e.key==="ArrowLeft"?-.2:.2;if(onOrbitDelta)onOrbitDelta(delta);else angle.current.yaw+=delta;}
        if(e.key==="ArrowUp")angle.current.pitch=Math.max(-1.2,angle.current.pitch-.2);if(e.key==="ArrowDown")angle.current.pitch=Math.min(1.2,angle.current.pitch+.2);
      }
    }}
    onClick={e=>{
      if(e.detail!==0&&suppress.current){suppress.current=false;return;}
      if(e.detail!==0&&canvas.current){
        const r=canvas.current.getBoundingClientRect(),x=(e.clientX-r.left)*SIZE/r.width,y=(e.clientY-r.top)*SIZE/r.height;
        const hit=[...hits.current].reverse().find(p=>Math.abs(x-p.x)<p.s*.4&&Math.abs(y-p.y)<p.s*.4);
        if(hit){wave.current={id:hit.id,until:performance.now()+1500};return;}
      }
      onEnter();
    }}>
    <span className="planet-fallback" aria-hidden="true"/>
    <canvas ref={canvas} width={SIZE} height={SIZE} aria-hidden="true"/>
  </button>;
}
