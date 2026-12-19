"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { paperLook } from "@/assets/paperArt";
import { useI18n } from "@/i18n";
import { LowPolyAvatar } from "./LowPolyAvatar";
import type { LiveSpriteHandle } from "./LiveSprite";
import { clampFloat } from "@/lib/planet/galaxy";

const CAST = [
  { id: "mira", look: paperLook(1), reaction: "shy", facing: -1 },
  { id: "wren", look: paperLook(2), reaction: "nod", facing: 1 },
  { id: "tobi", look: paperLook(0), reaction: "hop", facing: -1 },
] as const;
type CastId = typeof CAST[number]["id"];
type PropId = "lantern" | "letter";
type TargetId = CastId | PropId;
type Drag = { id:CastId; pointer:number; x:number;y:number; moved:boolean; dx:number;dy:number };
const isCast = (id:string):id is CastId => CAST.some(c=>c.id===id);

function PropArt({id}:{id:PropId}){
  return <svg viewBox="0 0 76 76" width="76" height="76" aria-hidden="true">
    {id==="lantern" ? <>
      <path d="M26 29 38 13 50 29 49 57 38 63 27 57Z" fill="#a87b48"/>
      <path d="M28 29 38 24 38 55 28 50Z" fill="#f6d58c"/>
      <path d="M38 24 48 29 48 50 38 55Z" fill="#e5a95b"/>
      <path d="m26 29 12-7 12 7-12 5Z" fill="#826244"/>
      <path d="m26 52 12 6 12-6-1 5-11 6-11-6Z" fill="#826244"/>
      <path d="M34 17V11L42 9V16" fill="none" stroke="#826244" strokeWidth="3" strokeLinejoin="round"/>
    </> : <>
      <path d="m12 29 27-11 27 23-28 16Z" fill="#b78b72"/>
      <path d="m12 25 27-11 27 23-28 16Z" fill="#f3e2ba"/>
      <path d="m12 25 26 15 1-26" fill="#fff2d8"/>
      <path d="m12 25 26 28 0-13 28-3" fill="#e0bd91"/>
      <path d="m33 37 7-3 5 5-7 4Z" fill="#b66551"/>
    </>}
  </svg>;
}

/** Pointer capture keeps a dragged person attached to the finger, even outside its resting target. */
export function FloatingCast({ reducedMotion, disabled }: { reducedMotion: boolean; disabled: boolean }) {
  const { t, tx, locale } = useI18n();
  const zh=locale==="zh-CN";
  const [active, setActive] = useState<{ id: CastId; speech: string; serial: number; target?:TargetId } | null>(null);
  const [dragging,setDragging]=useState<{id:CastId;dx:number;dy:number;target?:TargetId}|null>(null);
  const [offsets,setOffsets]=useState<Partial<Record<CastId,{x:number;y:number}>>>({});
  const root=useRef<HTMLDivElement>(null);
  const drag=useRef<Drag|null>(null);
  const suppress=useRef(false);
  const serial = useRef(0);
  const counts = useRef<Record<CastId, number>>({ mira: 0, wren: 0, tobi: 0 });
  const handles = useRef<Partial<Record<CastId, LiveSpriteHandle | null>>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const name=(id:CastId)=>tx(`home.cast.${id}.name`);
  const propName=(id:PropId)=>id==="lantern"?(zh?"灯笼":"Lantern"):(zh?"信件":"Letter");
  function react(id:CastId,target?:TargetId){
    clearTimeout(timer.current);
    const line=counts.current[id]++%3;
    let speech=tx(`home.cast.${id}.${line}`);
    if(target==="lantern")speech=zh?"这盏灯还亮着。":"The lantern is still glowing.";
    else if(target==="letter")speech=zh?"一封来自另一个世界的信！":"A letter from another world!";
    else if(target&&isCast(target)){
      speech=id==="mira"?(zh?`${name(target)}……晚上好。`:`${name(target)}… good evening.`):id==="wren"?(zh?"你也在这里。":"So you're here, too."):(zh?`${name(target)}，一起去冒险吧！`:`${name(target)}, let's go exploring!`);
      if(!reducedMotion)void handles.current[target]?.play("wave");
    }
    setActive({id,speech,serial:++serial.current,target});
    if(!reducedMotion)void handles.current[id]?.play("wave");
    timer.current=setTimeout(()=>setActive(null),4300);
  }
  function targetAt(x:number,y:number,id:CastId):TargetId|undefined{
    const candidates=root.current?.querySelectorAll<HTMLElement>("[data-float-target]");
    if(!candidates)return;
    let nearest:TargetId|undefined, distance=Infinity;
    for(const el of candidates){
      const key=el.dataset.floatTarget as TargetId;
      if(key===id)continue;
      const r=el.getBoundingClientRect(),d=Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2);
      if(x>=r.left-12&&x<=r.right+12&&y>=r.top-12&&y<=r.bottom+12&&d<distance){nearest=key;distance=d;}
    }
    return nearest;
  }
  function down(e:PointerEvent<HTMLButtonElement>,id:CastId){
    if(disabled||e.button!==0)return;
    e.stopPropagation();suppress.current=false;drag.current={id,pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false,dx:0,dy:0};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e:PointerEvent<HTMLButtonElement>){
    const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
    e.stopPropagation();
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(!d.moved&&Math.hypot(dx,dy)<6)return;
    d.moved=true;d.dx=dx;d.dy=dy;
    setDragging({id:d.id,dx,dy,target:targetAt(e.clientX,e.clientY,d.id)});
  }
  function end(e:PointerEvent<HTMLButtonElement>,cancel=false){
    const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
    e.stopPropagation();drag.current=null;setDragging(null);suppress.current=d.moved||cancel;
    if(!d.moved||cancel)return;
    const target=targetAt(e.clientX,e.clientY,d.id);
    if(target){react(d.id,target);return;}
    // Free drops remain on the stage, without allowing a character to get lost off-screen.
    const frame=root.current?.getBoundingClientRect(),btn=e.currentTarget.getBoundingClientRect();
    if(frame){
      const old=offsets[d.id]??{x:0,y:0};
      const x=clampFloat(btn.left+btn.width/2,frame.left+35,frame.right-35);
      const y=clampFloat(btn.top+btn.height/2,frame.top+42,frame.bottom-42);
      setOffsets(v=>({...v,[d.id]:{x:old.x+d.dx+x-(btn.left+btn.width/2),y:old.y+d.dy+y-(btn.top+btn.height/2)}}));
    }
  }
  const click=(id:CastId,keyboard:boolean)=>{
    if(!keyboard&&suppress.current){suppress.current=false;return;}
    if(active&&active.id!==id)react(active.id,id);else react(id);
  };
  return <div ref={root} className="planet-floating-cast galaxy-cast" data-reduced-motion={reducedMotion} aria-label={zh?"拖动角色到其他角色或物件":"Drag characters onto people or objects"}>
    {CAST.map(c=>{
      const reacting=active?.id===c.id||active?.target===c.id;
      const moving=dragging?.id===c.id;
      const offset=offsets[c.id]??{x:0,y:0};
      const style:CSSProperties={translate:`${offset.x+(moving?dragging.dx:0)}px ${offset.y+(moving?dragging.dy:0)}px`};
      return <div className={`planet-cast-slot planet-cast-${c.id}`} data-moving={moving} style={style} key={c.id}>
        <button type="button" className="planet-cast-button" disabled={disabled} data-float-target={c.id} data-drop-target={dragging?.target===c.id}
          aria-label={t("home.cast.greet",{name:name(c.id)})} data-cast={c.id} data-reacting={reacting}
          onPointerDown={e=>down(e,c.id)} onPointerMove={move} onPointerUp={e=>end(e)} onPointerCancel={e=>end(e,true)}
          onClick={e=>click(c.id,e.detail===0)}>
          <span className="planet-cast-float" aria-hidden="true"><span className="planet-cast-model" data-reaction={reacting?c.reaction:undefined} data-beat={reacting?(active?.serial??0)%2:undefined}>
            <LowPolyAvatar look={c.look} facing={c.facing} floating walking={false} reducedMotion={reducedMotion} speaking={reacting} animationRef={h=>{handles.current[c.id]=h;}}/>
          </span></span>
          <span className="planet-cast-name">{name(c.id)}</span>
        </button>
        {active?.id===c.id&&<span className="planet-cast-speech" aria-hidden="true">{active.speech}</span>}
      </div>;
    })}
    {(["lantern","letter"] as const).map(id=><button key={id} type="button" className={`galaxy-prop galaxy-prop-${id}`} data-float-target={id}
      data-drop-target={dragging?.target===id} data-prop-active={active?.target===id} disabled={disabled}
      aria-label={propName(id)} title={propName(id)} onClick={()=>react(active?.id??"tobi",id)}><span className="galaxy-prop-art"><PropArt id={id}/></span></button>)}
    <span role="status" className="sr-only">{active?`${name(active.id)}: ${active.speech}`:""}</span>
  </div>;
}
