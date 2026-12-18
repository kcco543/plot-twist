"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MyWorlds, byLastPlayed, useContinueWorld, useCreateWorld } from "@/components/worlds/MyWorlds";
import { useWorldName } from "@/components/worlds/worldNames";
import { Logo } from "@/components/Logo";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { SettingsModal } from "@/components/SettingsModal";
import { SyncBadge } from "@/components/sync/SyncBadge";
import { PixelButton, PixelLink } from "@/components/ui/PixelButton";
import { Panel } from "@/components/ui/Panel";
import { HomeCast } from "@/components/HomeCast";
import { BetaPanel } from "@/components/BetaPanel";
import { titleArt } from "@/assets/manifest";
import { useWorldIndex } from "@/lib/saves/worldSaves";
import { useSettings } from "@/lib/settingsStore";
import { useReducedMotion } from "@/lib/stage/useStage";
import { useI18n } from "@/i18n";
import { playDemo } from "@/lib/demo/demoWorld";

export default function TitleScreen() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [settingsOpen, setSettingsOpen] = useState(false);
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

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      {/* Short viewports may scroll rather than squeezing or clipping the menu. */}
      <main className="home-hero relative flex min-h-svh flex-col overflow-hidden">
        {/* Replaceable title art (src/assets/manifest.ts). Cropped, never stretched; its ground sits at the bottom. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={titleArt.src} alt="" aria-hidden className="pixelated pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom" />

        {/* Same content grid as every other screen: the top row's right edge lines up with the menu below. */}
        <div className="content-grid relative z-10 flex items-center justify-end gap-2" style={{ paddingTop: "max(12px, env(safe-area-inset-top, 0px))" }}>
          <SyncBadge />
          <LanguageSwitch />
        </div>

        <div className="home-main content-grid relative z-10 flex flex-1 flex-col items-center justify-center">
          <div className="home-brand flex w-full flex-col items-center">
            <div className="home-wordmark">
              <Logo />
            </div>
            <p className="home-tagline text-center font-head font-semibold leading-snug text-ink">
              {t("title.tagline1")}
              <br />
              <span className="text-rose">{t("title.tagline2")}</span>
            </p>
          </div>

          {/* A single storybook frame groups the actions; no decorative labels or loose badges. */}
          <Panel as="div" frame="cream" className="home-menu w-full max-w-[26rem]">
            <nav aria-label={t("title.menu")} className="flex flex-col gap-2.5">
              {last && (
                <PixelButton variant="calm" size="md" icon="play" onClick={() => continueWorld(last.id)} className="w-full">
                  <span className="block max-w-[15rem] truncate">{t("myWorlds.continueLast", { name: nameOf(last) })}</span>
                </PixelButton>
              )}
              <PixelLink href="/story" variant="primary" size="lg" icon="play" className="home-story-button w-full" data-play-story>
                <span className="flex flex-col items-start gap-1 leading-tight">
                  <span>{t("home.playStory")}</span>
                  <span className="font-body text-sm font-semibold text-ink-soft">{t("home.playStoryMeta")}</span>
                </span>
              </PixelLink>
              <div className="grid grid-cols-2 gap-2">
                <PixelButton variant="magic" size="sm" icon="plus" onClick={create} className="home-menu-action">
                  {t("home.createWorld")}
                </PixelButton>
                <PixelButton variant="calm" size="sm" icon="star" onClick={startDemo} className="home-menu-action" data-play-demo>
                  {t("home.sandboxDemo")}
                </PixelButton>
              </div>
              <div className="home-menu-tools">
                <PixelLink href="/library" variant="ghost" size="sm" icon="book">{t("library.menu")}</PixelLink>
                <PixelButton variant="ghost" size="sm" icon="gear" onClick={() => setSettingsOpen(true)}>{t("title.settings")}</PixelButton>
                {last && (
                  <PixelLink href="#my-worlds" variant="ghost" size="sm" icon="down" className="col-span-2">{t("myWorlds.heading")}</PixelLink>
                )}
              </div>
            </nav>
          </Panel>
        </div>

        <div className="home-grass relative z-10">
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
