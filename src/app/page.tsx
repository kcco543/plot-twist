"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MyWorlds, byLastPlayed, useContinueWorld, useCreateWorld } from "@/components/worlds/MyWorlds";
import { useWorldName } from "@/components/worlds/worldNames";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { SettingsModal } from "@/components/SettingsModal";
import { SyncBadge } from "@/components/sync/SyncBadge";
import { LivingPlanet } from "@/components/LivingPlanet";
import { PlanetThumbnail } from "@/components/PlanetThumbnail";
import type { WorldSave } from "@/lib/saves/worldSaves";
import { BetaPanel } from "@/components/BetaPanel";
import { useWorldIndex } from "@/lib/saves/worldSaves";
import { useSettings } from "@/lib/settingsStore";
import { useReducedMotion } from "@/lib/stage/useStage";
import { useI18n } from "@/i18n";
import { playDemo } from "@/lib/demo/demoWorld";
import "./planet-home.css";

export default function TitleScreen() {
  const { t, tx, locale } = useI18n();
  const router = useRouter();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [entering, setEntering] = useState(false);
  const [enteringWorld, setEnteringWorld] = useState<WorldSave | null>(null);
  const [orbitPage, setOrbitPage] = useState(0);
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
          {/* Original Dela Gothic One lettering with a custom split across TWIST. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/ui/twist-wordmark.png" width={2099} height={200} alt="PLOT TWIST!" />
        </h1>

        <div className="planet-stage" aria-label={zh ? "世界星系" : "Your worlds"}>
          <div className="planet-system">
            <LivingPlanet key={enteringWorld?.id ?? "new"} onEnter={() => enter()} reducedMotion={reducedMotion}
              entering={entering} locale={locale} theme={enteringWorld?.theme ?? "new"} seed={enteringWorld?.id ?? "living-planet"} showCast={false} typographic={!enteringWorld} />
            {satellites.map((world, i) => (
              <button type="button" className={`planet-satellite planet-slot-${i}`} key={world.id}
                onClick={() => enter(world)} disabled={entering} aria-label={`${nameOf(world)} — ${describe(world)}`}>
                <PlanetThumbnail theme={world.theme ?? "new"} seed={world.id} />
                <span className="planet-world-label"><strong>{nameOf(world)}</strong><small>{describe(world)}</small></span>
              </button>
            ))}
            {worlds.length === 0 && (
              <div className="planet-satellite planet-slot-1 planet-demo-orb">
                <LivingPlanet onEnter={startDemo} reducedMotion={reducedMotion} entering={entering} locale={locale}
                  theme="new" seed="living-planet" label={t("home.sandboxDemo")} />
                <span className="planet-world-label"><strong>{t("home.sandboxDemo")}</strong></span>
              </div>
            )}
            {worlds.length === 0 && (
              <Link href="/story" className="planet-satellite planet-slot-2 planet-example" aria-label={t("home.playStory") + " — " + t("home.playStoryMeta")}>
                <PlanetThumbnail theme="otherworld" seed="last-lantern-demo" />
                <span className="planet-world-label"><strong>{t("home.playStoryMeta")}</strong><small>{t("home.playStory")}</small></span>
              </Link>
            )}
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
          <p className="planet-hint">{zh ? "拖动旋转 · 点击进入" : "Drag to rotate · Click to enter"}</p>
        </div>

        <nav className="planet-bottom" aria-label={t("title.menu")}>
          <Link href="/story" data-play-story className="planet-story">
            <span aria-hidden="true">▶</span> <strong>{t("home.playStory")}</strong>
            <span className="planet-meta">{t("home.playStoryMeta")}</span>
          </Link>
          <button type="button" onClick={startDemo} data-play-demo>{t("home.sandboxDemo")}</button>
          {last && <button className="planet-continue" type="button" onClick={() => continueWorld(last.id)}>{t("myWorlds.continueLast", { name: nameOf(last) })}</button>}
        </nav>
      </main>

      <section id="beta" aria-label={t("beta.title")} className="planet-beta-band scroll-mt-4">
        <BetaPanel />
      </section>

      {index.worlds.length > 0 && (
        <section id="my-worlds" aria-label={t("myWorlds.heading")} className="planet-band scroll-mt-4">
          <div className="content-grid py-10 sm:py-14">
            <MyWorlds />
          </div>
        </section>
      )}

      <footer className="planet-band relative z-10 mt-auto border-t-2 border-line" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom, 0px))" }}>
        <div className="content-grid flex items-center justify-between gap-3 pt-3 font-label text-[10px] uppercase text-ink-soft">
          <span>{t("title.version")}</span>
          <span>© 2026 PLOT TWIST!</span>
        </div>
      </footer>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
