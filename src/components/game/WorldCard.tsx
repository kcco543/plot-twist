"use client";

import type { CSSProperties } from "react";
import { ArtImage } from "@/components/ui/ArtImage";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { worldArt } from "@/assets/manifest";
import { useI18n } from "@/i18n";
import type { World } from "@/lib/worlds";
import { worldToneStyle } from "@/lib/theme/worldTone";

/**
 * One of the four world types, as an illustration-led tile (DESIGN-SYSTEM.md §7).
 * Every world uses the same frame: picture (16:10, whole-pixel art), name in the story
 * serif, one line of description, quiet metadata. Only the picture differs.
 * A few lights in each picture twinkle (MOTION-SYSTEM.md §3), so the four worlds feel
 * inhabited without competing; selection is a sage outline, not a badge.
 * `saves` = how many of the player's world saves already use this type.
 */

/** Where each world's lights sit in its picture (% of the image), and their colour. */
const LIGHTS: Record<string, { color: string; spots: [number, number][] }> = {
  "western-fantasy": { color: "#f6e7a8", spots: [[22, 74], [61, 81], [84, 70]] }, // fireflies over the meadow
  modern: { color: "#ffd98a", spots: [[13, 38], [42, 52], [77, 31], [90, 58]] }, // windows switching on and off
  "ancient-china": { color: "#ffb36b", spots: [[23, 28], [58, 27], [88, 46]] }, // lanterns
  otherworld: { color: "#ffffff", spots: [[12, 16], [47, 9], [73, 22], [92, 12]] }, // stars
};

export function WorldCard({ world, selected, onSelect, saves = 0 }: { world: World; selected: boolean; onSelect: () => void; saves?: number }) {
  const { t, tl } = useI18n();
  const name = t(`worlds.list.${world.id}.name` as const);
  const tags = tl(`worlds.list.${world.id}.tags` as const);
  const lights = LIGHTS[world.id];
  return (
    <button
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      data-world-card={world.id}
      className="lp-world group relative flex h-full flex-col text-left outline-none"
      style={worldToneStyle(world.id)}
    >
      <div className="lp-world-art relative overflow-hidden rounded-[var(--r-3)]">
        <ArtImage art={worldArt[world.id]} alt={t("worlds.illustration", { name })} tagLabel={t("common.placeholder")} fit="cover" className="aspect-[16/10] w-full" />
        {lights && (
          <span aria-hidden className="pointer-events-none absolute inset-0">
            {lights.spots.map(([x, y], i) => (
              <span
                key={i}
                className="lp-world-light absolute size-[3px]"
                style={{ left: `${x}%`, top: `${y}%`, background: lights.color, "--light-delay": `${i * 1.3}s` } as CSSProperties}
              />
            ))}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col pt-4">
        <p className="flex items-center gap-2 text-xs text-ink-mute">
          {world.featured ? t("worlds.featured") : t("worlds.badge")}
          {selected && (
            <span className="ml-auto flex items-center gap-1 text-label">
              <PixelIcon name="check" size={10} /> {t("worlds.selected")}
            </span>
          )}
        </p>
        <h2 className="lp-story mt-1 text-[1.625rem] leading-tight text-ink">{name}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{t(`worlds.list.${world.id}.blurb` as const)}</p>
        <p className="mt-auto pt-4 text-[13px] text-ink-mute">
          {tags.join(" · ")}
          <span className="mx-2 text-line" aria-hidden>|</span>
          <span data-world-saves={saves} className={saves ? "text-label" : undefined}>
            {saves === 0 ? t("worlds.savesNone") : saves === 1 ? t("worlds.savesOne") : t("worlds.saves", { count: saves })}
          </span>
        </p>
      </div>
    </button>
  );
}
