"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LowPolyAvatar } from "@/components/LowPolyAvatar";
import { AVATAR_COLORS, AVATAR_OPTIONS, DEFAULT_AVATAR, normalizeAvatar, randomAvatar, renderAvatar, renderPortrait, type AvatarColor, type AvatarLook, type AvatarPart } from "@/lib/avatar/layers";
import type { Pixels } from "@/lib/sprites/frames";
import { gameActions } from "@/lib/gameStore";
import type { Character } from "@/lib/types";
import { useI18n } from "@/i18n";
import { LiveSprite, type LiveSpriteHandle } from "../LiveSprite";
import { PixelIcon } from "../ui/PixelIcon";
import { applyWardrobe, chooseAvatarPart, WARDROBE } from "@/lib/avatar/wardrobe";
import { useSettings } from "@/lib/settingsStore";
import { useReducedMotion } from "@/lib/stage/useStage";
import { Panel } from "../ui/Panel";
import { PixelButton } from "../ui/PixelButton";

/**
 * AVATAR DESIGNER — offline, layer-based pixel avatars (art + rules: lib/avatar/layers.ts).
 * --------------------------------------------------------------------------
 * Pick a choice per layer from thumbnails that show the WHOLE avatar with
 * that choice, plus colour swatches. The full-body preview is a LiveSprite,
 * so it already blinks and breathes the way it will in the game, and the
 * portrait beside it is the same pixels. Randomize, Undo and Reset work on
 * the recipe; "Save and apply" stores the sprite, the portrait AND the recipe
 * (so it can be reopened and edited later). A custom portrait the player made
 * elsewhere is never replaced. No AI, no network.
 */

type Section = AvatarPart | "looks";
type TabId = "looks" | "body" | "face" | "hair" | "outfit" | "extras";
const TABS: { id: TabId; parts: Section[] }[] = [
  { id: "looks", parts: ["looks"] },
  { id: "body", parts: ["body"] },
  { id: "face", parts: ["face", "eyes", "brows", "mouth"] },
  { id: "hair", parts: ["hairFront", "hairBack"] },
  { id: "outfit", parts: ["top", "bottom", "dress", "coat", "shoes"] },
  { id: "extras", parts: ["hat", "glasses", "jewelry", "accessory"] },
];
const COLOR_FOR: Partial<Record<AvatarPart, AvatarColor>> = {
  body: "skin", face: "skin", eyes: "eyeColor", hairFront: "hairColor", hairBack: "hairColor",
  top: "topColor", bottom: "bottomColor", dress: "dressColor", coat: "coatColor", shoes: "shoeColor",
  hat: "hatColor", jewelry: "accentColor", accessory: "accentColor",
};

/** Head-only layers get a close-up thumbnail (like choosing a hairstyle in a farming RPG); clothes show the whole body. */
const HEAD_PARTS = new Set<AvatarPart>(["face", "eyes", "brows", "mouth", "hairFront", "hairBack", "hat", "glasses", "jewelry"]);

function toDataUrl(px: Pixels): string {
  const c = document.createElement("canvas");
  c.width = px.w;
  c.height = px.h;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  ctx.putImageData(new ImageData(new Uint8ClampedArray(px.data), px.w, px.h), 0, 0);
  return c.toDataURL("image/png");
}

export function AvatarDesigner({ character }: { character: Character }) {
  const { t, tx } = useI18n();
  const saved = useMemo(() => normalizeAvatar(character.art?.avatar), [character.art?.avatar]);
  const [look, setLook] = useState<AvatarLook>(saved ?? DEFAULT_AVATAR);
  const [history, setHistory] = useState<AvatarLook[]>([]);
  const [tab, setTab] = useState<TabId>("looks");
  const [section, setSection] = useState<Section>("looks");
  const live = useRef<LiveSpriteHandle>(null);
  const reducedMotion = useReducedMotion(useSettings().reduceMotion);
  const [status, setStatus] = useState<"idle" | "saved">("idle");
  // URLs need a canvas: build them after mount only (no hydration mismatch).
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const change = (next: AvatarLook) => {
    setHistory((h) => [...h.slice(-29), look]);
    setLook(next);
    setStatus("idle");
  };
  const set = <K extends keyof AvatarLook>(k: K, v: AvatarLook[K]) => change({ ...look, [k]: v });
  const undo = () => {
    const prev = history.at(-1);
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    setLook(prev);
    setStatus("idle");
  };

  const sprite = useMemo(() => (ready ? toDataUrl(renderAvatar(look)) : ""), [look, ready]);
  const portrait = useMemo(() => (ready ? toDataUrl(renderPortrait(look)) : ""), [look, ready]);
  const parts = TABS.find((x) => x.id === tab)!.parts;
  const color = section === "looks" ? undefined : COLOR_FOR[section];
  const palette: string[] = color ? Array.from(new Set<string>([...AVATAR_COLORS[color], look[color]])) : [];
  // Only the visible category is rasterised. All other choices remain accessible.
  const choices = useMemo(() => {
    if (!ready) return [];
    if (section === "looks") return WARDROBE.map((p) => ({
      id: p.id, label: `avatar.wardrobe.${p.id}`, image: toDataUrl(renderAvatar(applyWardrobe(look, p.id))),
      selected: Object.entries(p.clothes).every(([k, v]) => look[k as keyof AvatarLook] === v),
      next: applyWardrobe(look, p.id),
    }));
    return AVATAR_OPTIONS[section].map((v) => {
      const next = chooseAvatarPart(look, section, v);
      return { id: v, label: `avatar.options.${v}`,
        image: toDataUrl(HEAD_PARTS.has(section) ? renderPortrait(next) : renderAvatar(next)),
        selected: look[section] === v && (!(section === "top" || section === "bottom") || look.dress === "none"),
        next };
    });
  }, [look, ready, section]);

  const save = () => {
    gameActions.saveSprite({ sprite, portrait, source: "edited", avatar: look }, character.name.trim() || t("common.unnamed"), character.id);
    setStatus("saved");
  };

  return (
    <Panel title={t("avatar.title")}>
      <div className="avatar-workbench">
        <div className="avatar-preview-column">
          <div className="avatar-preview-stage">
            <LowPolyAvatar look={look} reducedMotion={reducedMotion} />
            {sprite && <LiveSprite ref={live} src={sprite} label={t("avatar.preview")} className="avatar-live avatar-small-sprite" reducedMotion={reducedMotion} />}
            {portrait && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={portrait} alt={t("avatar.portrait")} width={96} height={96} className="avatar-preview-portrait pixelated" />
            )}
            <button type="button" className="avatar-wave px-focus" aria-label={t("avatar.wave")} title={t("avatar.wave")} disabled={!sprite} onClick={() => void live.current?.play("wave")}>
              <PixelIcon name="hand" size={15} />
            </button>
          </div>
          <div className="grid w-full grid-cols-3 gap-1.5">
            <button type="button" className="avatar-tool px-focus" onClick={() => change(randomAvatar())}>{t("avatar.random")}</button>
            <button type="button" className="avatar-tool px-focus" onClick={undo} disabled={!history.length}>{t("avatar.undo")}</button>
            <button type="button" className="avatar-tool px-focus" onClick={() => change(saved ?? DEFAULT_AVATAR)}>{t("avatar.reset")}</button>
          </div>
          <PixelButton variant="primary" icon="check" onClick={save} disabled={!sprite || status === "saved"} className="w-full" data-avatar-save>
            {t("avatar.save")}
          </PixelButton>
          <p role="status" className="text-center text-sm text-ink-soft empty:hidden">
            {status === "saved" ? t("avatar.saved") : character.portraits ? t("avatar.keepPortrait") : ""}
          </p>
        </div>

        <div className="min-w-0">
          <div className="avatar-tabs" role="group" aria-label={t("avatar.title")}>
            {TABS.map((x) => (
              <button key={x.id} type="button" aria-pressed={tab === x.id} className="avatar-tab px-focus" onClick={() => { setTab(x.id); setSection(x.parts[0]); }}>
                {tx(`avatar.tabs.${x.id}`)}
              </button>
            ))}
          </div>
          {parts.length > 1 && (
            <div className="avatar-subtabs" role="group" aria-label={tx(`avatar.tabs.${tab}`)}>
              {parts.map((p) => (
                <button key={p} type="button" aria-pressed={section === p} className="avatar-subtab px-focus" onClick={() => setSection(p)}>
                  {tx(`avatar.parts.${p}`)}
                </button>
              ))}
            </div>
          )}
          <div className="avatar-picker">
            <div className={`avatar-options ${section === "looks" ? "avatar-wardrobe" : ""}`} role="group" aria-label={section === "looks" ? t("avatar.tabs.looks") : tx(`avatar.parts.${section}`)}>
              {choices.map((choice) => (
                <button key={choice.id} type="button" className="avatar-option px-focus" aria-pressed={choice.selected} onClick={() => change(choice.next)} title={tx(choice.label)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={choice.image} alt="" width={32} height={32} className="pixelated avatar-option-art" />
                  <span className="avatar-option-label">{tx(choice.label)}</span>
                </button>
              ))}
            </div>
            {color && (
              <fieldset className="avatar-color-group">
                <legend className="avatar-legend">{tx(`avatar.colors.${color}`)}</legend>
                <div className="flex flex-wrap gap-2">
                  {palette.map((c, i) => (
                    <button key={c} type="button" className="avatar-swatch px-focus" style={{ backgroundColor: c }} aria-label={t("avatar.swatch", { n: i + 1 })} aria-pressed={look[color] === c} onClick={() => set(color, c)} />
                  ))}
                </div>
              </fieldset>
            )}
          </div>
        </div>
      </div>
    </Panel>
  );
}
