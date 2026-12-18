"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MyWorlds, byLastPlayed, useContinueWorld, useCreateWorld } from "@/components/worlds/MyWorlds";
import { useWorldName } from "@/components/worlds/worldNames";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { SettingsModal } from "@/components/SettingsModal";
import { SyncBadge } from "@/components/sync/SyncBadge";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { StorybookButton, StorybookLink } from "@/components/ui/StorybookButton";
import { HomeCast } from "@/components/HomeCast";
import { BetaPanel } from "@/components/BetaPanel";
import { useWorldIndex } from "@/lib/saves/worldSaves";
import { useSettings } from "@/lib/settingsStore";
import { useReducedMotion } from "@/lib/stage/useStage";
import { useI18n } from "@/i18n";
import { playDemo } from "@/lib/demo/demoWorld";
import "./sunny-home.css";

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
    <div className="sunny-home flex min-h-dvh flex-col">
      <main className="sunny-main">
        <header className="sunny-header">
          <div className="sunny-header-tools">
            <StorybookLink href="/library" variant="quiet" icon="book">{t("library.menu")}</StorybookLink>
            <StorybookButton variant="quiet" icon="gear" onClick={() => setSettingsOpen(true)}>{t("title.settings")}</StorybookButton>
          </div>
          <div className="sunny-header-tools">
            <SyncBadge compact />
            <LanguageSwitch />
          </div>
        </header>

        <div className="sunny-hero">
          <div className="sunny-intro">
            <h1 className="sunny-wordmark font-shout" aria-label="PLOT TWIST!">
              <span>PLOT</span>
              <span>TWIST<span className="sunny-bang">!</span></span>
            </h1>
            {t("title.subtitle") && <p className="sunny-subtitle font-display">{t("title.subtitle")}</p>}
            <p className="sunny-tagline font-head">
              {t("title.tagline1")}<br />{t("title.tagline2")}
            </p>
          </div>

          <nav className="sunny-actions" aria-label={t("title.menu")}>
            <StorybookLink href="/story" variant="primary" icon="play" data-play-story>
              <span className="sunny-story-copy">
                <strong>{t("home.playStory")}</strong>
                <span>{t("home.playStoryMeta")}</span>
              </span>
              <PixelIcon name="right" size={16} className="sunny-arrow" />
            </StorybookLink>
            <div className="sunny-secondary">
              <StorybookButton variant="yellow" icon="plus" onClick={create}>
                {t("home.createWorld")}
              </StorybookButton>
              <StorybookButton variant="cream" icon="star" onClick={startDemo} data-play-demo>
                {t("home.sandboxDemo")}
              </StorybookButton>
            </div>
            {last && (
              <div className="sunny-saved">
                <StorybookButton variant="quiet" icon="play" onClick={() => continueWorld(last.id)}>
                  <span className="truncate">{t("myWorlds.continueLast", { name: nameOf(last) })}</span>
                </StorybookButton>
                <StorybookLink href="#my-worlds" variant="quiet" icon="down">{t("myWorlds.heading")}</StorybookLink>
              </div>
            )}
          </nav>

          <div className="sunny-stage">
            {/* Original homepage-only scene. Characters are live sprites, not baked into the artwork. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/ui/sunny-storybook.webp" width={724} height={543} alt="" aria-hidden="true" className="sunny-scene" fetchPriority="high" />
            <div className="sunny-cast"><HomeCast reducedMotion={reducedMotion} /></div>
          </div>
        </div>
      </main>

      <section id="beta" aria-label={t("beta.title")} className="sunny-band scroll-mt-4">
        <div className="content-grid py-8 sm:py-10">
          <BetaPanel />
        </div>
      </section>

      {index.worlds.length > 0 && (
        <section id="my-worlds" aria-label={t("myWorlds.heading")} className="sunny-band scroll-mt-4">
          <div className="content-grid py-10 sm:py-14">
            <MyWorlds />
          </div>
        </section>
      )}

      <footer className="sunny-band relative z-10 mt-auto border-t-2 border-line" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom, 0px))" }}>
        <div className="content-grid flex items-center justify-between gap-3 pt-3 font-label text-[10px] uppercase text-ink-soft">
          <span>{t("title.version")}</span>
          <span>© 2026 PLOT TWIST!</span>
        </div>
      </footer>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
