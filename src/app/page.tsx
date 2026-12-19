"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { FloatingCast } from "@/components/FloatingCast";
import { environmentArt } from "@/assets/manifest";
import { useRouter } from "next/navigation";
import { MyWorlds, byLastPlayed, useContinueWorld, useCreateWorld } from "@/components/worlds/MyWorlds";
import { useWorldName } from "@/components/worlds/worldNames";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { SettingsModal } from "@/components/SettingsModal";
import { SyncBadge } from "@/components/sync/SyncBadge";
import { LivingPlanet } from "@/components/LivingPlanet";
import { PlanetThumbnail } from "@/components/PlanetThumbnail";
import type { WorldSave } from "@/lib/saves/worldSaves";
import { useWorldIndex } from "@/lib/saves/worldSaves";
import { useSettings } from "@/lib/settingsStore";
import { useReducedMotion } from "@/lib/stage/useStage";
import { useI18n } from "@/i18n";
import { playDemo } from "@/lib/demo/demoWorld";
import { advanceOrbit, galaxySlot } from "@/lib/planet/galaxy";
import "./planet-home.css";

const EmbeddedStory = dynamic(() => import("@/components/story/LanternStory").then(m => m.LanternStory), { ssr: false });

export default function TitleScreen() {
  const { t, tx, locale } = useI18n();
  const router = useRouter();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const storySection = useRef<HTMLElement>(null);
  const storyButton = useRef<HTMLButtonElement>(null);
  const [entering, setEntering] = useState(false);
  const [enteringWorld, setEnteringWorld] = useState<WorldSave | null>(null);
  const [orbitPage, setOrbitPage] = useState(0);
  const galaxyRef = useRef<HTMLDivElement>(null);
  const orbitPhase = useRef(0);
  const [orbitPaused, setOrbitPaused] = useState(false);
  const slotStyle = (slot:number):CSSProperties => {
    const p=galaxySlot(slot,orbitPhase.current);
    return {left:p.x+"%",top:p.y+"%",scale:p.scale,zIndex:p.depth<0?1:3};
  };
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const reset = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(reset.current); }, []);
  const index = useWorldIndex();
  const nameOf = useWorldName();
  const create = useCreateWorld();
  const continueWorld = useContinueWorld();
  const reducedMotion = useReducedMotion(useSettings().reduceMotion);
  // Read after hydration (the save index only exists in the browser).
  const worlds = [...index.worlds].sort(byLastPlayed);
  const last = worlds[0] ?? null;
  const pageCount = Math.max(1, Math.ceil(worlds.length / 4));
  const page = Math.min(orbitPage, pageCount - 1);
  const satellites = worlds.slice(page * 4, page * 4 + 4);
  // Update only the orbiting DOM nodes, not the React tree or the planet canvases.
  // The orbital clock is independent from pointer and camera input.
  useEffect(()=>{
    const stage=galaxyRef.current;
    if(!stage||reducedMotion||orbitPaused||entering||storyOpen)return;
    let frame=0,last:number|undefined;
    let visible=true;
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});
    observer.observe(stage);
    const tick=(now:number)=>{
      const elapsed=last===undefined?0:now-last;
      last=now;
      // A stationary target during hover or keyboard focus is easier to select.
      const inspecting=stage.querySelector(".planet-satellite:hover,.planet-satellite:focus-visible,.planet-satellite:active");
      if(visible&&!document.hidden&&!inspecting){
        orbitPhase.current=advanceOrbit(orbitPhase.current,elapsed);
        stage.querySelectorAll<HTMLElement>("[data-orbit-slot]").forEach(node=>{
          const p=galaxySlot(Number(node.dataset.orbitSlot),orbitPhase.current);
          node.style.left=p.x+"%";node.style.top=p.y+"%";node.style.scale=String(p.scale);
          node.style.zIndex=p.depth<0?"1":"3";
        });
      }
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return()=>{cancelAnimationFrame(frame);observer.disconnect();};
  },[reducedMotion,orbitPaused,entering,storyOpen,page,worlds.length]);
  const describe = (w: WorldSave) => [
    w.theme ? tx(`worlds.list.${w.theme}.name`) : t("myWorlds.noTheme"),
    w.characterCount === 0 ? t("myWorlds.noCharacters") : w.characterCount === 1 ? t("myWorlds.character") : t("myWorlds.characters", { count: w.characterCount }),
  ].join(" · ");
  const startDemo = () => {
    if (playDemo(locale)) router.push("/play");
  };

  const enter = (world: WorldSave | null = null) => {
    if (entering) return;
    const navigate = () => world ? continueWorld(world.id) : create();
    if (reducedMotion) { navigate(); return; }
    setEnteringWorld(world);
    setEntering(true);
    timer.current = setTimeout(() => {
      navigate();
      reset.current = setTimeout(() => { setEntering(false); setEnteringWorld(null); }, 850);
    }, 570);
  };
  const zh = locale === "zh-CN";
  const openStory = () => {
    setStoryOpen(true);
    storySection.current?.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth", block: "start" });
  };
  const closeStory = () => {
    setStoryOpen(false);
    storySection.current?.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth", block: "start" });
    requestAnimationFrame(() => storyButton.current?.focus({ preventScroll: true }));
  };

  return (
    <div className="planet-home flex min-h-dvh flex-col">
      <main className="planet-hero" data-entering={entering}>
        <header className="planet-top">
          <nav aria-label={t("title.menu")} className="planet-utility">
            <Link href="/library">{t("library.menu")}</Link>
            <button type="button" onClick={() => setSettingsOpen(true)}>{t("title.settings")}</button>
          </nav>
          <div className="planet-utility">
            <SyncBadge compact />
            <LanguageSwitch />
          </div>
        </header>

        <h1 className="planet-wordmark">
          PLOT TWIST!
        </h1>

        <div className="planet-stage" aria-label={zh ? "世界星系" : "Your worlds"}>
          <div ref={galaxyRef} className="planet-system galaxy-system"
            aria-label={zh ? "围绕中心星球公转的世界" : "Worlds orbiting the central planet"}>
            <LivingPlanet key={enteringWorld?.id ?? "new"} onEnter={() => enter()} reducedMotion={reducedMotion}
              entering={entering} locale={locale} theme={enteringWorld?.theme ?? "new"} seed={enteringWorld?.id ?? "living-planet"} showCast={!enteringWorld} />
            {satellites.map((world, i) => (
              <button type="button" className={`planet-satellite planet-slot-${i}`} style={slotStyle(i)} data-orbit-slot={i} key={world.id}
                onClick={() => enter(world)} disabled={entering} aria-label={`${nameOf(world)} — ${describe(world)}`}>
                <PlanetThumbnail theme={world.theme ?? "new"} seed={world.id} />
                <span className="planet-world-label"><strong>{nameOf(world)}</strong><small>{describe(world)}</small></span>
              </button>
            ))}
            {worlds.length === 0 && (
              <button type="button" className="planet-satellite planet-slot-1 planet-demo-orb" style={slotStyle(1)} data-orbit-slot={1}
                onClick={startDemo} disabled={entering} aria-label={t("home.sandboxDemo")}>
                <PlanetThumbnail theme="western-fantasy" seed="sandbox-demo" />
                <span className="planet-world-label"><strong>{t("home.sandboxDemo")}</strong></span>
              </button>
            )}
            {worlds.length === 0 && (
              <button type="button" onClick={openStory} className="planet-satellite planet-slot-2 planet-example" style={slotStyle(2)} data-orbit-slot={2} aria-label={t("home.playStory") + " — " + t("home.playStoryMeta")}>
                <PlanetThumbnail theme="otherworld" seed="last-lantern-demo" />
                <span className="planet-world-label"><strong>{t("home.playStoryMeta")}</strong><small>{t("home.playStory")}</small></span>
              </button>
            )}
            <FloatingCast reducedMotion={reducedMotion} disabled={entering} />
          </div>
          {pageCount > 1 && <nav className="planet-pagination" aria-label={zh ? "其他世界" : "More worlds"}>
            <button type="button" disabled={page === 0 || entering} onClick={() => setOrbitPage(page - 1)} aria-label={zh ? "上一组世界" : "Previous worlds"}>←</button>
            <span aria-live="polite">{page + 1} / {pageCount}</span>
            <button type="button" disabled={page === pageCount - 1 || entering} onClick={() => setOrbitPage(page + 1)} aria-label={zh ? "下一组世界" : "Next worlds"}>→</button>
          </nav>}
        </div>

        <div className="planet-copy">
          <p className="planet-tagline">{zh ? "创造角色，让故事自己发生。" : "Create the characters. Let their stories unfold."}</p>
          <button type="button" className="planet-enter" onClick={() => enter()} disabled={entering}>{t("home.createWorld")} <span aria-hidden="true">↗</span></button>
          <div className="planet-hint-row">
            <p className="planet-hint">{zh ? "点击星球进入 · 拖动角色互动" : "Click a planet · Drag characters together"}</p>
            {!reducedMotion&&<button type="button" className="planet-orbit-toggle" aria-label={orbitPaused?(zh?"继续公转":"Resume orbit"):(zh?"暂停公转":"Pause orbit")}
              title={orbitPaused?(zh?"继续公转":"Resume orbit"):(zh?"暂停公转":"Pause orbit")} aria-pressed={orbitPaused} onClick={()=>setOrbitPaused(v=>!v)}>
              <span aria-hidden="true">{orbitPaused?"▶":"Ⅱ"}</span>
            </button>}
          </div>
        </div>

        <nav className="planet-bottom" aria-label={t("title.menu")}>
          <button type="button" onClick={openStory} data-play-story className="planet-story">
            <span aria-hidden="true">▶</span> <strong>{t("home.playStory")}</strong>
            <span className="planet-meta">{t("home.playStoryMeta")}</span>
          </button>
          <button type="button" onClick={startDemo} data-play-demo>{t("home.sandboxDemo")}</button>
          {last && <button className="planet-continue" type="button" onClick={() => continueWorld(last.id)}>{t("myWorlds.continueLast", { name: nameOf(last) })}</button>}
        </nav>
      </main>

      <section ref={storySection} id="story-example" className="planet-story-example" aria-label={zh ? "互动故事示例" : "Interactive story example"}>
        {storyOpen ? <EmbeddedStory embedded onClose={closeStory} /> : <div className="planet-story-cover">
          <div className="planet-story-art" aria-hidden="true">
            {/* The real in-game paper diorama, not a decorative mockup. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={environmentArt.otherworld.interior.src} alt="" loading="lazy" />
          </div>
          <div className="planet-story-intro">
            <p className="planet-story-duration">{zh ? "互动故事 · 3 分钟" : "Interactive story · 3 min"}</p>
            <h2>{t("lantern.title")}</h2>
            <p>{zh ? "灯笼正在熄灭。和 Mira、Wren、Tobi 一起寻找答案，你的选择将改变结局。" : "The lantern is fading. Explore with Mira, Wren and Tobi. Your choices shape the ending."}</p>
            <button ref={storyButton} type="button" className="planet-enter" onClick={openStory}>{zh ? "开始故事" : "Play the story"} <span aria-hidden="true">↗</span></button>
            <Link href="/story" className="planet-story-full">{zh ? "全屏游玩" : "Play full screen"} ↗</Link>
          </div>
        </div>}
      </section>

      {index.worlds.length > 0 && (
        <section id="my-worlds" aria-label={t("myWorlds.heading")} className="planet-band scroll-mt-4">
          <div className="content-grid py-10 sm:py-14">
            <MyWorlds />
          </div>
        </section>
      )}

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
