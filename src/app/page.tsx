"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MyWorlds, byLastPlayed, useContinueWorld, useCreateWorld } from "@/components/worlds/MyWorlds";
import { useWorldName } from "@/components/worlds/worldNames";
import { Logo } from "@/components/Logo";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { SettingsModal } from "@/components/SettingsModal";
import { SyncBadge } from "@/components/sync/SyncBadge";
import { PixelButton } from "@/components/ui/PixelButton";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { LivingScene } from "@/components/art/LivingScene";
import { TextReveal } from "@/components/motion/TextReveal";
import { pixelCover } from "@/components/motion/PixelTransition";
import { BetaPanel } from "@/components/BetaPanel";
import { useWorldIndex } from "@/lib/saves/worldSaves";
import { useI18n } from "@/i18n";
import { findDemoWorldId, playDemo } from "@/lib/demo/demoWorld";

export default function TitleScreen() {
  const { t, locale } = useI18n();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const index = useWorldIndex();
  const nameOf = useWorldName();
  const create = useCreateWorld();
  const continueWorld = useContinueWorld();
  const last = [...index.worlds].sort(byLastPlayed)[0] ?? null;
  // Read after hydration (the save index only exists in the browser).
  const router = useRouter();
  // Entering the game dissolves the cover into pixels first (MOTION-SYSTEM.md §4).
  const startDemo = () =>
    pixelCover().then(() => {
      if (playDemo(locale)) router.push("/play");
    });
  const demoId = useMemo(() => (index.worlds.length ? findDemoWorldId() : null), [index]);
  const quiet = "px-focus inline-flex min-h-11 items-center gap-2 text-sm text-ink-soft transition-colors duration-150 hover:text-ink";

  return (
    <div className="flex min-h-dvh flex-col">
      {/*
        The cover: one living illustration, full-bleed, with the title in its sky.
        Everything else waits below the fold or behind a quiet link.
      */}
      <main className="relative flex min-h-[100svh] flex-col overflow-hidden">
        <div className="absolute inset-0">
          <LivingScene variant="cover" />
        </div>

        <div className="content-grid relative z-10 flex items-center justify-end gap-2 sm:justify-between" style={{ paddingTop: "max(12px, env(safe-area-inset-top, 0px))" }}>
          <a href="#beta" className={`${quiet} !hidden whitespace-nowrap !text-xs !text-ink-mute hover:!text-ink sm:!inline-flex`}>
            {t("title.version")}
          </a>
          <div className="flex items-center gap-1 sm:gap-2">
            <SyncBadge compact />
            <LanguageSwitch />
            <PixelButton size="sm" variant="ghost" icon="gear" onClick={() => setSettingsOpen(true)} aria-label={t("title.settings")} className="min-w-11" data-home-settings />
          </div>
        </div>

        <div className="content-grid relative z-10 flex flex-1 flex-col justify-start pb-[34svh] pt-[7svh] sm:pt-[9svh] lg:pb-[30svh]">
          <Logo />
          <p className="lp-story mt-5 max-w-[26rem] text-[1.375rem] leading-snug text-ink-soft italic sm:mt-7 sm:text-[1.75rem]">
            <TextReveal text={t("title.tagline1")} delay={150} />{" "}
            <TextReveal text={t("title.tagline2")} delay={500} className="text-ink" />
          </p>

          <nav aria-label={t("title.menu")} className="lp-stagger mt-8 flex max-w-[22rem] flex-col gap-3 sm:mt-10 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center">
            {last ? (
              <>
                <PixelButton variant="primary" size="lg" icon="play" onClick={() => pixelCover().then(() => continueWorld(last.id))}>
                  <span className="block max-w-[15rem] truncate">{t("myWorlds.continueLast", { name: nameOf(last) })}</span>
                </PixelButton>
                {demoId !== last.id && (
                  <PixelButton variant="secondary" size="lg" icon="star" onClick={startDemo} data-play-demo>
                    {t("quickstart.play")}
                  </PixelButton>
                )}
                <PixelButton variant="secondary" size="lg" icon="plus" onClick={create}>
                  {t("title.createOwn")}
                </PixelButton>
              </>
            ) : (
              <>
                {/* First visit: one obvious way in. The demo needs no account, setup or AI. */}
                <PixelButton variant="primary" size="lg" icon="play" onClick={startDemo} data-play-demo>
                  {t("quickstart.play")}
                </PixelButton>
                <PixelButton variant="secondary" size="lg" icon="plus" onClick={create}>
                  {t("title.createOwn")}
                </PixelButton>
              </>
            )}
          </nav>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">
            {index.worlds.length > 0 && (
              <a href="#my-worlds" className={quiet}>
                <PixelIcon name="globe" size={12} />
                {t("myWorlds.heading")}
              </a>
            )}
            <Link href="/library" className={quiet}>
              <PixelIcon name="book" size={12} />
              {t("library.menu")}
            </Link>
            <a href="#beta" className={quiet}>
              {t("beta.howTo")}
            </a>
          </div>
        </div>
      </main>

      {index.worlds.length > 0 && (
        <section id="my-worlds" aria-label={t("myWorlds.heading")} className="scroll-mt-4 border-t border-line">
          <div className="content-grid py-16 sm:py-24">
            <MyWorlds />
          </div>
        </section>
      )}

      <section id="beta" aria-label={t("beta.title")} className="scroll-mt-4 border-t border-line">
        <div className="content-grid py-16 sm:py-24">
          <BetaPanel />
        </div>
      </section>

      <footer className="relative z-10 mt-auto border-t border-line" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom, 0px))" }}>
        <div className="content-grid flex items-center justify-between gap-3 pt-3 text-xs text-ink-mute">
          <span>{t("title.version")}</span>
          <span>© 2026 PLOT TWIST!</span>
        </div>
      </footer>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
