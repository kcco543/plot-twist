"use client";

import type { CSSProperties } from "react";
import { DIRECTION_COLUMN, LICENSED_ATLAS, LICENSED_PRESETS, type LicensedPreset, type SpriteDirection } from "@/lib/sprites/licensedPresets";

export function LicensedSprite({ preset, direction = "down", walking = false, reducedMotion = false, size = 32 }: {
  preset: LicensedPreset; direction?: SpriteDirection; walking?: boolean; reducedMotion?: boolean; size?: number;
}) {
  const start = -preset.row * 4 * size;
  return <span aria-hidden className={`pixelated block licensed-sprite ${walking && !reducedMotion ? "licensed-walk" : ""}`}
    style={{ width: size, height: size, backgroundImage: `url(${LICENSED_ATLAS})`,
      backgroundSize: `${4 * size}px ${4 * LICENSED_PRESETS.length * size}px`,
      backgroundPositionX: -DIRECTION_COLUMN[direction] * size,
      backgroundPositionY: start, backgroundRepeat: "no-repeat",
      "--licensed-start": `${start}px`, "--licensed-end": `${start - 4 * size}px` } as CSSProperties}/>;
}
