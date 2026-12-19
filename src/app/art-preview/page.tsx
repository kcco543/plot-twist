"use client";

import { useState, type PointerEvent } from "react";
import Link from "next/link";
import { useI18n } from "@/i18n";
import "./preview.css";

const lines = [
  ["The old observatory has been silent for a hundred years. Tonight, a lantern is still burning.", "这座古老的天文台沉寂了百年。今晚，却仍有一盏灯亮着。"],
  ["Mira approaches the courtyard. The crystals hum softly as she passes.", "米拉走近庭院，水晶在她经过时轻轻鸣响。"],
  ["A tiny constellation appears in the stone. The light was waiting for someone.", "石板上浮现出一小片星座。原来，那束光一直在等待某个人。"],
  ["Mira leaves the lantern burning. Some mysteries are better kept alive.", "米拉让灯继续亮着。有些谜题，值得留给未来。"]
];

export default function ArtPreview() {
  const { locale, setLocale } = useI18n();
  const cn = locale === "zh-CN";
  const tr = (a: string, b: string) => cn ? b : a;
  const [point, setPoint] = useState({ x: 49, y: 71 });
  const [step, setStep] = useState(0);
  const [facing, setFacing] = useState(1);
  const [jump, setJump] = useState(0);
  function walk(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.max(27, Math.min(73, (e.clientX - r.left) / r.width * 100));
    const y = Math.max(43, Math.min(76, (e.clientY - r.top) / r.height * 100));
    setFacing(x < point.x ? -1 : 1);
    setPoint({ x, y });
    setStep(s => Math.max(s, 1));
  }
  return <main className="art-proto">
    <header className="art-nav"><Link href="/" className="art-pin">PLOT TWIST!</Link><div className="art-langs"><button onClick={() => setLocale("en")} aria-pressed={!cn}>EN</button><button onClick={() => setLocale("zh-CN")} aria-pressed={cn}>中</button></div></header>
    <div className="art-heading"><div><p className="art-kicker">{tr("Otherworld / Art preview", "异世界 / 美术预览")}</p><h1>{tr("The quiet observatory", "静谧的天文台")}</h1></div><Link href="/" className="art-back">{tr("Return to galaxy", "返回星系")} ↗</Link></div>
    <div className="art-layout">
      <section className="art-stage" onPointerDown={walk} aria-label={tr("Click the courtyard to move Mira", "点击庭院移动米拉")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="art-map" src="/assets/art-preview/observatory.webp" alt={tr("Handcrafted low-poly celestial observatory", "低多边形手工天文台")} draggable={false}/>
        <div className="art-person" style={{left: point.x+"%", top: point.y+"%"}}>
          <span className="art-shadow"/>
          <button className="art-character" onPointerDown={e => e.stopPropagation()} onClick={() => {setJump(s=>s+1); setStep(s=>Math.max(1,s));}} aria-label={tr("Interact with Mira", "与米拉互动")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={jump} className={jump ? "art-hop" : ""} src="/assets/art-preview/mira.webp" style={{scale: facing+" 1"}} alt="Mira" draggable={false}/>
          </button>
          <span className="art-name">Mira</span>
        </div>
        <span className="art-instruction">{tr("Tap the courtyard to walk", "点击庭院行走")}</span>
      </section>
      <aside className="art-dialogue">
        <div className="art-dialogue-head"><span>{tr("Narrator", "旁白")}</span><span>{step+1} / {lines.length}</span></div>
        <p aria-live="polite">{lines[step][cn?1:0]}</p>
        <div className="art-actions">
          <button onClick={() => setStep(s=>Math.min(3,s+1))} disabled={step===3}>{tr("Observe", "观察")}</button>
          <button onClick={() => {setStep(0);setPoint({x:49,y:71});setFacing(1);}}>{tr("Restart", "重新开始")}</button>
        </div>
      </aside>
    </div>
    <p className="art-note">{tr("Visual prototype · Static generated art · No Scenario credits required. Walkable courtyard only; not the production map engine.", "视觉样板 · 静态生成素材 · 不消耗 Scenario 额度。仅演示庭院行走，非正式地图引擎。")}</p>
  </main>;
}
