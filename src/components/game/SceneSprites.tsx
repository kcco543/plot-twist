"use client";

import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { artFor } from "@/lib/character/art";
import { useI18n } from "@/i18n";
import { useStageSize } from "./PixelStage";
import { paperLook } from "@/assets/paperArt";
import { LowPolyAvatar } from "../LowPolyAvatar";
import { LiveSprite } from "../LiveSprite";
import { useSettings } from "@/lib/settingsStore";
import { useReducedMotion } from "@/lib/stage/useStage";
import type { FrameEdit } from "@/lib/sprites/frames";
import type { Emotion } from "@/lib/emotion/emotions";
import type { Character } from "@/lib/types";
import { actorBounds, PAPER_CANVAS, paperScale } from "@/lib/avatar/stageGeometry";
import type { ActorView } from "@/lib/stage/sim";

/** Stage size and sprite size, in art pixels (320×192 room, 32×32 sprites). */
export const STAGE = { width: 320, height: 192, floorY: 176, left: 56, right: 264, sprite: 32 };

/** Max characters drawn in the scene. */
export const MAX_ON_STAGE = 6;

/**
 * Top-of-head point of a character as fractions (0–1) of the stage size.
 * Sprites, name tags, emotion effects and speech bubbles all read the same
 * live position (from the stage simulation), so everything anchored to a
 * character follows it while it walks and when the stage is resized.
 */
export function anchorOf(view: { x: number; y: number; pose?: string | null; walking?: boolean } | null | undefined, size: { width: number; height: number } = STAGE, character?: Character): { x: number; y: number } | null {
  if (!view) return null;
  return { x: view.x / size.width, y: (view.y - actorBounds(character,view,size).top) / size.height };
}

/**
 * The face a feeling shows, drawn into the sprite's own pixels (lib/sprites/frames.ts)
 * so it works for every sprite: built-in, avatar-designer and AI-made alike.
 */
const FACE: Partial<Record<Emotion, FrameEdit[]>> = {
  happy: ["laugh"],
  excited: ["laugh"],
  affectionate: ["blush"],
  embarrassed: ["blush", "lookDown"],
  sad: ["sad"],
  anxious: ["lookDown"],
  surprised: ["surprised"],
  frustrated: ["sad"],
};

const byId = (actors: ActorView[]) => new Map(actors.map((a) => [a.id, a]));

/** Sprites, drawn inside the scaled stage (crisp art). Click/tap to select. Nearer characters (lower on screen) draw on top. */
export function SceneSprites({
  characters,
  actors,
  selectedId,
  onSelect,
  onPressStart,
}: {
  characters: Character[];
  actors: ActorView[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Pointer pressed on a character (drag-to-talk). A plain click still selects. */
  onPressStart?: (id: string, e: ReactPointerEvent<HTMLElement>) => void;
}) {
  const { t } = useI18n();
  const reducedMotion = useReducedMotion(useSettings().reduceMotion);
  const pos = byId(actors);
  const size = useStageSize();
  return (
    <>
      {characters.slice(0, MAX_ON_STAGE).map((c) => {
        const a = pos.get(c.id);
        if (!a) return null;
        const active = c.id === selectedId;
        const art = artFor(c).sprite;
        const look = c.art?.avatar ?? (!c.art ? paperLook(c.portrait) : null);
        const bounds = actorBounds(c,a,size);
        const scale = paperScale(size,a.y);
        const motion = a.body ? `body-${a.body}` : a.walking ? "body-walk" : active && a.state === "idle" ? "animate-bob" : "";
        return (
          <button
            key={c.id}
            onClick={() => onSelect(c.id)}
            onPointerDown={onPressStart ? (e) => onPressStart(c.id, e) : undefined}
            onContextMenu={onPressStart ? (e) => e.preventDefault() : undefined}
            aria-pressed={active}
            aria-label={t("play.selectCharacter", { name: c.name.trim() || t("common.unnamed") })}
            data-actor={c.id}
            data-state={a.state}
            data-emotion={a.emotion}
            data-pose={a.pose ?? undefined}
            className="actor-hit group absolute cursor-grab select-none focus-visible:outline-1 focus-visible:outline-dashed focus-visible:outline-label"
            // Touching a character never scrolls the page: touch-and-hold drags them instead.
            style={{ left: a.x - bounds.halfW, top: a.y - bounds.top, width: bounds.halfW*2, height: bounds.top+bounds.bottom, zIndex: a.y, touchAction: onPressStart ? "none" : undefined, WebkitTouchCallout: "none" } as CSSProperties}
          >
            {!look && <span className="absolute bottom-0 left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-full bg-ink/20" aria-hidden />}
            <span
              key={`${a.body ?? (a.walking ? "walk" : "")}:${a.bodyKey}`}
              className={look ? "absolute inset-0 block" : `relative block ${motion}`}
              // Sitting: the legs fold out of sight and the body drops a few pixels (whole art pixels, so edges stay crisp).
              style={{ transformOrigin: "50% 100%", ...(!look && !art.smooth && a.pose === "sit" && !a.walking ? { transform: "translateY(5px)", clipPath: "inset(0 0 7px 0)" } : {}) }}
            >
              {/* Breathes and blinks on its own; mouth moves while speaking; face follows the current emotion. */}
              {look ? <LowPolyAvatar look={look} walking={a.walking} reducedMotion={reducedMotion} facing={a.facing} speaking={a.state === "speaking"} emotion={a.emotion} stage stageScale={scale} sitting={a.pose==="sit"&&!a.walking} style={{left:bounds.halfW-PAPER_CANVAS.size*scale/2,top:bounds.top-PAPER_CANVAS.foot*scale}} /> : art.smooth ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={art.src} alt="" draggable={false} className="block size-8 object-contain" style={{ transform: a.facing < 0 ? "scaleX(-1)" : undefined }} />
              ) : <LiveSprite
                src={art.src}
                facing={a.facing < 0 ? -1 : 1}
                hold={FACE[a.emotion] ?? []}
                loop={a.state === "speaking" ? "talk" : null}
                idle={!a.walking}
                reducedMotion={reducedMotion}
                className="block size-8"
              />}
            </span>
          </button>
        );
      })}
    </>
  );
}

/** Name tags + selection marker, drawn in the unscaled overlay so text stays readable. */
export function SceneLabels({
  characters,
  actors,
  selectedId,
  speakingId = null,
}: {
  characters: Character[];
  actors: ActorView[];
  selectedId: string | null;
  speakingId?: string | null;
}) {
  const { t } = useI18n();
  const size = useStageSize();
  const pos = byId(actors);
  const shown = characters.slice(0, MAX_ON_STAGE).filter((c) => pos.has(c.id));
  return (
    <>
      {shown.map((c) => {
        const a = pos.get(c.id)!;
        const active = c.id === selectedId;
        const speaking = c.id === speakingId;
        return (
          <span
            key={c.id}
            className="absolute -translate-x-1/2"
            style={{ left: `${(a.x / size.width) * 100}%`, top: `${((Math.min(a.y + 7,size.height-7)) / size.height) * 100}%`, zIndex: speaking ? 3 : active ? 2 : 1 }}
          >
            <span
              className={`flex max-w-24 items-center gap-1 rounded-sm px-1.5 py-[2px] font-head text-[11px] font-bold leading-tight sm:text-xs ${
                speaking ? "bg-pink-hi text-ink shadow-[inset_0_-2px_0_var(--color-pink)]" : active ? "bg-butter text-ink" : "bg-white/90 text-ink"
              }`}
            >
              {speaking && (
                <svg width="8" height="7" viewBox="0 0 4 4" shapeRendering="crispEdges" className="shrink-0 animate-blink text-rose" aria-hidden>
                  <path d="M0 0h4v2H2L1 3V2H0z" fill="currentColor" />
                </svg>
              )}
              <span className="truncate">{c.name.trim() || t("common.unnamed")}</span>
            </span>
          </span>
        );
      })}
      {shown.map((c) => {
        if (c.id !== selectedId) return null;
        const a = pos.get(c.id)!;
        return (
          <span
            key="marker"
            aria-hidden
            className="absolute -translate-x-1/2 animate-bob text-label"
            style={{ left: `${(a.x / size.width) * 100}%`, top: `calc(${((a.y - actorBounds(c,a,size).top) / size.height) * 100}% - 16px)` }}
          >
            <svg width="12" height="10" viewBox="0 0 6 5" shapeRendering="crispEdges" fill="currentColor">
              <rect x="0" y="0" width="6" height="1" fill="var(--color-ink)" />
              <rect x="0" y="1" width="6" height="1" />
              <rect x="1" y="2" width="4" height="1" />
              <rect x="2" y="3" width="2" height="1" />
            </svg>
          </span>
        );
      })}
    </>
  );
}
