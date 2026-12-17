"use client";

import { useEffect, useRef, useState } from "react";
import { ACCESSORIES, CLOTH_COLORS, DEFAULT_LOOK, HAIR, HAIR_COLORS, OUTFITS, SKIN_COLORS, drawLook, type Look } from "@/lib/sprites/dressUp";
import { gameActions } from "@/lib/gameStore";
import type { Character } from "@/lib/types";
import { useI18n } from "@/i18n";
import { Panel } from "../ui/Panel";
import { PixelButton } from "../ui/PixelButton";

export function DressUp({ character }: { character: Character }) {
  const { t, tx } = useI18n();
  const [look, setLook] = useState(DEFAULT_LOOK);
  const [saved, setSaved] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const ctx = canvas.current?.getContext("2d"); if (ctx) drawLook(ctx, look); }, [look]);
  const change = <K extends keyof Look>(key: K, value: Look[K]) => { setLook((l) => ({ ...l, [key]: value })); setSaved(false); };
  const apply = () => {
    const sprite = canvas.current;
    if (!sprite) return;
    const portrait = document.createElement("canvas"); portrait.width = portrait.height = 96;
    const ctx = portrait.getContext("2d"); if (!ctx) return;
    ctx.imageSmoothingEnabled = false; ctx.drawImage(sprite, 4, 0, 24, 24, 0, 0, 96, 96);
    gameActions.saveSprite({ sprite: sprite.toDataURL("image/png"), portrait: portrait.toDataURL("image/png"), source: "edited" }, character.name.trim() || t("common.unnamed"), character.id);
    setSaved(true);
  };
  const choices = (key: "hair" | "outfit" | "accessory", values: readonly string[]) => <fieldset className="flex flex-col gap-2">
    <legend className="mb-2 font-label text-xs uppercase text-label">{tx(`polish.${key}`)}</legend>
    <div className="flex flex-wrap gap-1">{values.map((v) => <button key={v} type="button" className={`px-focus min-h-10 px-3 text-sm font-semibold ${look[key] === v ? "bg-lavender-hi shadow-[inset_0_0_0_2px_var(--color-label)]" : "bg-well hover:bg-lavender-hi"}`} aria-pressed={look[key] === v} onClick={() => change(key, v as Look[typeof key])}>{tx(`polish.options.${v}`)}</button>)}</div>
  </fieldset>;
  const colors = (key: "hairColor" | "clothColor" | "skin", values: readonly string[]) => <fieldset>
    <legend className="mb-2 font-label text-xs uppercase text-label">{tx(`polish.${key}`)}</legend>
    <div className="flex flex-wrap gap-2">{values.map((color, i) => <button key={color} type="button" className="px-focus size-10 border-2 border-line" style={{backgroundColor: color, outline: look[key] === color ? "3px solid var(--color-label)" : undefined, outlineOffset: 2}} aria-label={t("polish.color", {n: i+1})} aria-pressed={look[key] === color} onClick={() => change(key, color)} />)}</div>
  </fieldset>;
  return <Panel title={t("polish.dressUp")}>
    <div className="grid gap-6 md:grid-cols-[12rem_1fr]">
      <div className="flex flex-col items-center gap-3">
        <div className="px-checker grid size-44 place-items-center"><canvas ref={canvas} width={32} height={32} role="img" aria-label={t("polish.preview")} className="pixelated size-40" /></div>
        <PixelButton variant="primary" icon="check" onClick={apply} disabled={saved}>{t(saved ? "polish.applied" : "polish.applyLook")}</PixelButton>
        {character.portraits && <p className="text-center text-sm text-ink-soft">{t("polish.keepPortrait")}</p>}
        {saved && <span role="status" className="text-sm font-bold text-mint-deep">{t("polish.applied")}</span>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{choices("hair", HAIR)}{colors("hairColor", HAIR_COLORS)}{choices("outfit", OUTFITS)}{colors("clothColor", CLOTH_COLORS)}{choices("accessory", ACCESSORIES)}{colors("skin", SKIN_COLORS)}</div>
    </div>
  </Panel>;
}
