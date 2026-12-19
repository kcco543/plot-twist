"use client";

import { useRouter } from "next/navigation";
import { ActionBar, ScreenHeader } from "@/components/ScreenHeader";
import { PlanetThumbnail } from "@/components/PlanetThumbnail";
import { PixelButton, PixelLink } from "@/components/ui/PixelButton";
import { gameActions, useSave } from "@/lib/gameStore";
import { WORLDS, getWorld } from "@/lib/worlds";
import { useI18n } from "@/i18n";

export default function WorldSelectPage() {
  const { t, tx, locale } = useI18n();
  const zh=locale==="zh-CN";
  const cues = zh ? ["城堡 · 森林", "城市 · 高楼", "山水 · 楼阁", "晶体 · 幻境"] : ["Castles · Forests","Cities · Skylines","Mountains · Temples","Crystals · Reverie"];
  const router = useRouter();
  const save = useSave();
  const selected = getWorld(save.worldId);

  return (
    <>
      <main className="world-select-main content-grid flex-1 pt-8 sm:pt-10">
        <ScreenHeader kicker={t("worlds.kicker")} title={t("worlds.heading")} />
        <div role="radiogroup" aria-label={t("worlds.group")} className="world-planet-row">
          {WORLDS.map((w, i) => (
            <button key={w.id} type="button" role="radio" aria-checked={save.worldId===w.id} className="world-planet-choice" onClick={()=>gameActions.selectWorld(w.id)}>
              <PlanetThumbnail theme={w.id} seed={w.id}/>
              <strong>{tx(`worlds.list.${w.id}.name`)}</strong>
              <small>{cues[i]}</small>

            </button>
          ))}
        </div>
      </main>
      <ActionBar>
        <PixelLink href="/" variant="ghost" icon="left">
          {t("common.title")}
        </PixelLink>
        <p className="order-first w-full text-center font-label text-xs uppercase text-ink-soft sm:order-none sm:w-auto" aria-live="polite">
          {selected ? (
            <>
              {t("worlds.selectedLabel")} <span style={{ color: selected.accent }}>{tx(`worlds.list.${selected.id}.name`)}</span>
            </>
          ) : (
            t("worlds.none")
          )}
        </p>
        <PixelButton variant="primary" iconRight="right" disabled={!selected} onClick={() => router.push("/studio")}>
          {t("common.continue")}
        </PixelButton>
      </ActionBar>
    </>
  );
}
