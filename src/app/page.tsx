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
import { BetaPanel } from "@/components/BetaPanel";
import { useWorldIndex } from "@/lib/saves/worldSaves";
import { useSettings } from "@/lib/settingsStore";
import { useReducedMotion } from "@/lib/stage/useStage";
import { useI18n } from "@/i18n";
import { playDemo } from "@/lib/demo/demoWorld";
import "./planet-home.css";

export default function TitleScreen() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [entering, setEntering] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const reset = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(reset.current); }, []);
  const index = useWorldIndex();
  const nameOf = useWorldName();
  const create = useCreateWorld();
  const continueWorld = useContinueWorld();
  const reducedMotion = useReducedMotion(useSettings().reduceMotion);
  // Read after hydration (the save index only exists in the browser).
  const last = [...index.worlds].sort(byLastPlayed)[0] ?? null;
  const startDemo = () => {
    if (playDemo(locale)) router.push("/play");
  };

  const enter = () => {
    if (entering) return;
    if (reducedMotion) { create(); return; }
    setEntering(true);
    timer.current = setTimeout(() => {
      create();
      reset.current = setTimeout(() => setEntering(false), 850);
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
          {/* Wordmark extracted from the author's own 1-01 homepage mockup. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/ui/planet-wordmark.png" width={714} height={63} alt="PLOT TWIST!" />
        </h1>

        <div className="planet-stage">
          <LivingPlanet onEnter={enter} reducedMotion={reducedMotion} entering={entering} locale={locale} />
        </div>

        <div className="planet-copy">
          <p className="planet-tagline">{zh ? "创造角色，让故事自己发生。" : "Create the characters. Let their stories unfold."}</p>
          <button type="button" className="planet-enter" onClick={enter} disabled={entering}>{t("home.createWorld")} <span aria-hidden="true">↗</span></button>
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

      <section id="beta" aria-label={t("beta.title")} className="planet-band scroll-mt-4">
        <div className="content-grid py-8 sm:py-10">
          <BetaPanel />
        </div>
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
