"use client";

import { useState } from "react";
import { MyWorlds, byLastPlayed, useContinueWorld, useCreateWorld } from "@/components/worlds/MyWorlds";
import { useWorldName } from "@/components/worlds/worldNames";
import { Logo } from "@/components/Logo";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { SettingsModal } from "@/components/SettingsModal";
import { SyncBadge } from "@/components/sync/SyncBadge";
import { PixelButton, PixelLink } from "@/components/ui/PixelButton";
import { Sparkle } from "@/components/ui/Deco";
import { HomeCast } from "@/components/HomeCast";
import { BetaPanel } from "@/components/BetaPanel";
import { titleArt } from "@/assets/manifest";
import { useWorldIndex } from "@/lib/saves/worldSaves";
import { useSettings } from "@/lib/settingsStore";
import { useReducedMotion } from "@/lib/stage/useStage";
import { useI18n } from "@/i18n";

export default function TitleScreen() {
  const { t } = useI18n();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const index = useWorldIndex();
  const nameOf = useWorldName();
  const create = useCreateWorld();
  const continueWorld = useContinueWorld();
  const reducedMotion = useReducedMotion(useSettings().reduceMotion);
  // Read after hydration (the save index only exists in the browser).
  const last = [...index.worlds].sort(byLastPlayed)[0] ?? null;

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      {/* The hero is exactly one screen tall, so the cast always stands on the visible grass. */}
      <main className="relative flex min-h-svh flex-col overflow-hidden">
        {/* Replaceable title art (src/assets/manifest.ts). Cropped, never stretched; its ground sits at the bottom. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={titleArt.src} alt="" aria-hidden className="pixelated pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom" />

        {/* Same content grid as every other screen: the top row's right edge lines up with the menu below. */}
        <div className="content-grid relative z-10 flex items-center justify-end gap-2" style={{ paddingTop: "max(12px, env(safe-area-inset-top, 0px))" }}>
          <SyncBadge />
          <LanguageSwitch />
        </div>

        <div className="content-grid relative z-10 flex flex-1 flex-col items-center justify-center pt-4 pb-4">
          <div className="relative">
            <Logo />
            <span aria-hidden className="pointer-events-none absolute inset-0 text-white">
              <Sparkle size={14} twinkle className="absolute -left-6 top-2" />
              <Sparkle size={10} twinkle delay={700} className="absolute -right-4 top-1/3 text-butter-hi" />
              <Sparkle size={12} twinkle delay={1400} className="absolute -bottom-2 left-1/4 text-pink-hi" />
            </span>
          </div>
          <p className="mt-5 max-w-md text-center font-head text-lg font-semibold leading-snug text-ink sm:mt-7 sm:text-2xl">
            {t("title.tagline1")}
            <br />
            <span className="text-rose">{t("title.tagline2")}</span>
          </p>

          {/* Two ways in: play a ready-made story (no account, setup or AI), or make your own world. */}
          <nav aria-label={t("title.menu")} className="mt-7 flex w-full max-w-[22rem] flex-col items-stretch gap-3 sm:mt-9">
            <PixelLink href="/story" variant="primary" size="lg" icon="play" data-play-story>
              {/* Names the finished example story, so first-time visitors see what the app makes. */}
              <span className="flex flex-col items-start leading-tight">
                <span>{t("home.playStory")}</span>
                <span className="font-body text-xs font-semibold opacity-80">{t("home.playStoryMeta")}</span>
              </span>
            </PixelLink>
            <PixelButton variant="magic" size="md" icon="plus" onClick={create}>
              {t("title.createOwn")}
            </PixelButton>
            {last && (
              <PixelButton variant="calm" size="md" icon="undo" onClick={() => continueWorld(last.id)}>
                <span className="block max-w-[15rem] truncate">{t("myWorlds.continueLast", { name: nameOf(last) })}</span>
              </PixelButton>
            )}
            <div className="home-links mt-1 flex flex-wrap items-center justify-center gap-x-1 gap-y-1 font-label text-xs uppercase">
              {last && (
                <>
                  <a href="#my-worlds" className="home-link">{t("myWorlds.heading")}</a>
                  <span aria-hidden>·</span>
                </>
              )}
              <a href="/library" className="home-link">{t("library.menu")}</a>
              <span aria-hidden>·</span>
              <button type="button" className="home-link" onClick={() => setSettingsOpen(true)}>{t("title.settings")}</button>
              <span aria-hidden>·</span>
              <a href="#beta" className="home-link">{t("beta.title")}</a>
            </div>
          </nav>
        </div>

        <div className="relative z-10 pb-[max(6px,env(safe-area-inset-bottom,0px))]">
          <HomeCast reducedMotion={reducedMotion} />
        </div>
      </main>

      <section id="beta" aria-label={t("beta.title")} className="paper-band scroll-mt-4">
        <div className="content-grid py-8 sm:py-10">
          <BetaPanel />
        </div>
      </section>

      {index.worlds.length > 0 && (
        <section id="my-worlds" aria-label={t("myWorlds.heading")} className="paper-band scroll-mt-4">
          <div className="content-grid py-10 sm:py-14">
            <MyWorlds />
          </div>
        </section>
      )}

      <footer className="paper-band relative z-10 mt-auto border-t-2 border-line" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom, 0px))" }}>
        <div className="content-grid flex items-center justify-between gap-3 pt-3 font-label text-[10px] uppercase text-ink-soft">
          <span>{t("title.version")}</span>
          <span>© 2026 PLOT TWIST!</span>
        </div>
      </footer>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
