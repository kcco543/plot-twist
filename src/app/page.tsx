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
import { ArtImage } from "@/components/ui/ArtImage";
import { worldArt } from "@/assets/manifest";
import { WORLDS } from "@/lib/worlds";
import { worldToneStyle } from "@/lib/theme/worldTone";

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
  const quiet = "px-focus inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink underline-offset-4 transition-colors duration-150 hover:underline";

  return (
    <div className="flex min-h-dvh flex-col">
      {/*
        The cover: a Sunlight Yellow field. The living landscape is drawn without its sky,
        so the hills, village and cast stand on the yellow itself: the boundary between
        the colour field and the artwork is the artwork's own silhouette.
      */}
      <main className="ba-field-sun relative flex min-h-[100svh] flex-col overflow-hidden">
        <div className="absolute inset-x-0 bottom-0 h-[44svh] min-h-[300px] sm:h-[46svh]">
          <LivingScene variant="cover" sky={false} />
        </div>

        <div className="content-grid relative z-10 flex items-center justify-end gap-2 sm:justify-between" style={{ paddingTop: "max(12px, env(safe-area-inset-top, 0px))" }}>
          <a href="#beta" className={`${quiet} !hidden whitespace-nowrap !text-xs !text-ink-soft hover:!text-ink sm:!inline-flex`}>
            {t("title.version")}
          </a>
          <div className="flex items-center gap-1 sm:gap-2">
            <SyncBadge compact />
            <LanguageSwitch />
            <PixelButton size="sm" variant="ghost" icon="gear" onClick={() => setSettingsOpen(true)} aria-label={t("title.settings")} className="min-w-11" data-home-settings />
          </div>
        </div>

        <div className="content-grid relative z-10 flex flex-1 flex-col justify-start pb-[max(46svh,320px)] pt-[3svh] sm:pt-[5svh]">
          <Logo />
          <p className="ba-display mt-5 max-w-[34rem] text-[2rem] text-ink sm:mt-7 sm:text-[3rem] lg:text-[3.5rem]">
            <TextReveal text={t("title.tagline1")} delay={150} className="block" />
            <TextReveal text={t("title.tagline2")} delay={450} className="block text-[#2e6f71]" />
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

      {/* The four worlds: the game's own environment art on a deep teal field, staggered rather than gridded. */}
      <section aria-labelledby="home-worlds" className="ba-field-teal relative">
        <div aria-hidden className="ba-edge ba-edge--tufts" style={{ "--edge": "var(--ba-teal)" } as React.CSSProperties} />
        <div className="content-grid py-16 sm:py-24">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-[32rem]">
              <h2 id="home-worlds" className="ba-display text-[2rem] sm:text-[2.75rem]">{t("title.worldsHeading")}</h2>
              <p className="mt-3 text-[1.0625rem] leading-relaxed text-[#e4efe8]">{t("title.worldsBody")}</p>
            </div>
            <PixelButton variant="secondary" icon="right" onClick={create} className="self-start sm:self-auto">
              {t("title.worldsCta")}
            </PixelButton>
          </div>
          <ul className="lp-stagger mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:mt-14 lg:grid-cols-4 lg:gap-x-6">
            {WORLDS.map((w, i) => (
              <li key={w.id} className={i % 2 === 1 ? "lg:mt-14" : ""} style={worldToneStyle(w.id)}>
                <div className="overflow-hidden rounded-[10px] shadow-[0_0_0_3px_var(--ba-ink),0_6px_0_3px_var(--world-accent)]">
                  <ArtImage art={worldArt[w.id]} alt={t("worlds.illustration", { name: t(`worlds.list.${w.id}.name` as const) })} fit="cover" className="aspect-[16/10] w-full" />
                </div>
                <p className="lp-story mt-5 text-xl font-semibold sm:text-2xl">{t(`worlds.list.${w.id}.name` as const)}</p>
                <p className="mt-1 text-sm leading-snug text-[#d7e6df]">{t(`worlds.list.${w.id}.blurb` as const)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="relative">
        <div aria-hidden className="ba-edge ba-edge--hills" style={{ "--edge": "var(--lp-canvas)" } as React.CSSProperties} />
      </div>

      {index.worlds.length > 0 && (
        <section id="my-worlds" aria-label={t("myWorlds.heading")} className="scroll-mt-4">
          <div className="content-grid py-16 sm:py-24">
            <MyWorlds />
          </div>
        </section>
      )}

      <section id="beta" aria-label={t("beta.title")} className={`scroll-mt-4 ${index.worlds.length > 0 ? "border-t border-line" : ""}`}>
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
