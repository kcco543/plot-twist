"use client";

import { useState } from "react";
import { useI18n } from "@/i18n";
import { LICENSED_PRESETS, getLicensedPreset, type SpriteDirection } from "@/lib/sprites/licensedPresets";
import { useSettings } from "@/lib/settingsStore";
import { useReducedMotion } from "@/lib/stage/useStage";
import { gameActions } from "@/lib/gameStore";
import type { Character } from "@/lib/types";
import { Panel } from "../ui/Panel";
import { PixelButton } from "../ui/PixelButton";
import { LicensedSprite } from "./LicensedSprite";
import { ArtImage } from "../ui/ArtImage";

const directions: SpriteDirection[] = ["down", "left", "up", "right"];
export function LicensedSpriteLibrary({ character }: { character: Character }) {
  const { t, locale } = useI18n();
  const reduced = useReducedMotion(useSettings().reduceMotion);
  const [chosen, setChosen] = useState(character.art?.licensedPreset ?? LICENSED_PRESETS[0].id);
  const [direction, setDirection] = useState<SpriteDirection>("down");
  const [walk, setWalk] = useState(true);
  const selected = getLicensedPreset(chosen) ?? LICENSED_PRESETS[0];
  const applied = character.art?.licensedPreset === selected.id;
  const apply = () => gameActions.saveSprite({
    sprite: selected.sprite, portrait: selected.portrait, source: "licensed", licensedPreset: selected.id,
  }, character.name.trim() || selected.name[locale], character.id);
  return <Panel title={t("licensedSprites.title")}>
    <div className="grid gap-5 md:grid-cols-[11rem_minmax(0,1fr)]">
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center justify-center gap-2 w-full px-checker py-3">
          <LicensedSprite preset={selected} direction={direction} walking={walk} reducedMotion={reduced} size={64}/>
          <ArtImage art={{src:selected.portrait,width:96,height:96,placeholder:false}} alt={selected.name[locale]} className="w-16" showTag={false}/>
        </div>
        <div className="flex flex-wrap justify-center gap-1" aria-label={t("licensedSprites.direction")}>
          {directions.map((d,i)=><PixelButton key={d} size="sm" variant={direction===d?"magic":"ghost"} aria-label={t(`licensedSprites.${d}`)} aria-pressed={direction===d} onClick={()=>setDirection(d)}>{["↓","←","↑","→"][i]}</PixelButton>)}
        </div>
        <PixelButton size="sm" variant="ghost" aria-pressed={walk} onClick={()=>setWalk(!walk)}>{t(walk?"licensedSprites.pause":"licensedSprites.walk")}</PixelButton>
        <PixelButton variant="primary" size="sm" disabled={applied} onClick={apply}>{t(applied?"licensedSprites.applied":"licensedSprites.apply")}</PixelButton>
        {character.portraits && <p className="text-xs text-ink-soft text-center">{t("licensedSprites.keepPortrait")}</p>}
      </div>
      <div className="grid grid-cols-2 min-[470px]:grid-cols-3 xl:grid-cols-4 gap-2">
        {LICENSED_PRESETS.map(p=><button type="button" key={p.id} aria-pressed={p.id===selected.id} onClick={()=>setChosen(p.id)}
          className={`px-focus flex flex-col items-center justify-center gap-1 p-2 text-center text-sm min-w-0 ${p.id===selected.id?"bg-lavender-hi ring-2 ring-label":"bg-well hover:bg-lavender-hi"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.sprite} width={32} height={32} className="pixelated size-12" alt=""/>
          <span>{p.name[locale]}</span>
        </button>)}
      </div>
    </div>
    <p className="mt-3 text-xs text-ink-soft">{t("licensedSprites.credit")} <a className="underline" href="https://github.com/sparklinlabs/superpowers-asset-packs/tree/e8674a03ab4456802f71f848c4df79eccca23f7a/ninja-adventure" target="_blank" rel="noreferrer">Pixel-boy / Sparklin Labs · CC0</a></p>
  </Panel>;
}
