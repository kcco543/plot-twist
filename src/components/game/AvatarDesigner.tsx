"use client";

import { useEffect, useMemo, useState } from "react";
import { AVATAR_COLORS, AVATAR_OPTIONS, DEFAULT_AVATAR, normalizeAvatar, randomAvatar, renderAvatar, renderPortrait, type AvatarColor, type AvatarLook, type AvatarPart } from "@/lib/avatar/layers";
import type { Pixels } from "@/lib/sprites/frames";
import { gameActions } from "@/lib/gameStore";
import type { Character } from "@/lib/types";
import { useI18n } from "@/i18n";
import { LiveSprite } from "../LiveSprite";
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

const TABS: { id: "body" | "face" | "hair" | "outfit" | "extras"; parts: (AvatarPart | AvatarColor)[] }[] = [
  { id: "body", parts: ["body", "skin"] },
  { id: "face", parts: ["face", "eyes", "eyeColor", "brows", "mouth"] },
  { id: "hair", parts: ["hairFront", "hairBack", "hairColor"] },
  { id: "outfit", parts: ["top", "topColor", "bottom", "bottomColor", "dress", "dressColor", "coat", "coatColor", "shoes", "shoeColor"] },
  { id: "extras", parts: ["hat", "hatColor", "glasses", "jewelry", "accessory", "accentColor"] },
];

const isColor = (p: string): p is AvatarColor => p in AVATAR_COLORS;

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
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("body");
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
  // One full-avatar thumbnail per choice, only for the open tab.
  const thumbs = useMemo(() => {
    if (!ready) return {} as Record<string, string>;
    const out: Record<string, string> = {};
    for (const p of parts) if (!isColor(p)) for (const v of AVATAR_OPTIONS[p]) {
        const next = { ...look, [p]: v };
        out[`${p}:${v}`] = toDataUrl(HEAD_PARTS.has(p) ? renderPortrait(next) : renderAvatar(next));
      }
    return out;
  }, [look, parts, ready]);

  const save = () => {
    gameActions.saveSprite({ sprite, portrait, source: "edited", avatar: look }, character.name.trim() || t("common.unnamed"), character.id);
    setStatus("saved");
  };

  return (
    <Panel title={t("avatar.title")}>
      <div className="grid gap-5 md:grid-cols-[13rem_1fr]">
        {/* Preview: live sprite (it blinks and breathes) and the matching portrait. */}
        <div className="flex flex-col items-center gap-3 md:sticky md:top-20 md:self-start">
          <div className="flex items-end gap-3">
            <div className="px-checker grid size-32 place-items-center">{sprite && <LiveSprite src={sprite} label={t("avatar.preview")} className="size-32" />}</div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {portrait && <img src={portrait} alt={t("avatar.portrait")} width={96} height={96} className="pixelated size-16 bg-well" />}
          </div>
          <div className="grid w-full grid-cols-3 gap-1.5">
            <button type="button" className="avatar-tool px-focus" onClick={() => change(randomAvatar())}>{t("avatar.random")}</button>
            <button type="button" className="avatar-tool px-focus" onClick={undo} disabled={!history.length}>{t("avatar.undo")}</button>
            <button type="button" className="avatar-tool px-focus" onClick={() => change(saved ?? DEFAULT_AVATAR)}>{t("avatar.reset")}</button>
          </div>
          <PixelButton variant="primary" icon="check" onClick={save} disabled={!sprite || status === "saved"} className="w-full" data-avatar-save>
            {t("avatar.save")}
          </PixelButton>
          <p role="status" className="min-h-5 text-center text-sm text-ink-soft">
            {status === "saved" ? t("avatar.saved") : character.portraits ? t("avatar.keepPortrait") : ""}
          </p>
        </div>

        <div className="min-w-0">
          <div role="tablist" aria-label={t("avatar.title")} className="avatar-tabs">
            {TABS.map((x) => (
              <button key={x.id} type="button" role="tab" aria-selected={tab === x.id} className="avatar-tab px-focus" onClick={() => setTab(x.id)}>
                {tx(`avatar.tabs.${x.id}`)}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="mt-4 flex flex-col gap-4">
            {parts.map((p) =>
              isColor(p) ? (
                <fieldset key={p}>
                  <legend className="avatar-legend">{tx(`avatar.colors.${p}`)}</legend>
                  <div className="flex flex-wrap gap-2">
                    {AVATAR_COLORS[p].map((c, i) => (
                      <button
                        key={c}
                        type="button"
                        className="avatar-swatch px-focus"
                        style={{ backgroundColor: c }}
                        aria-label={t("avatar.swatch", { n: i + 1 })}
                        aria-pressed={look[p] === c}
                        onClick={() => set(p, c)}
                      />
                    ))}
                  </div>
                </fieldset>
              ) : (
                <fieldset key={p}>
                  <legend className="avatar-legend">{tx(`avatar.parts.${p}`)}</legend>
                  <div className="avatar-options">
                    {AVATAR_OPTIONS[p].map((v) => (
                      <button key={v} type="button" className="avatar-option px-focus" aria-pressed={look[p] === v} onClick={() => set(p, v as AvatarLook[typeof p])} title={tx(`avatar.options.${v}`)}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {thumbs[`${p}:${v}`] && <img src={thumbs[`${p}:${v}`]} alt="" width={32} height={32} className="pixelated size-12" />}
                        <span className="avatar-option-label">{tx(`avatar.options.${v}`)}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
              ),
            )}
          </div>
        </div>
      </div>
    </Panel>
  );
}
