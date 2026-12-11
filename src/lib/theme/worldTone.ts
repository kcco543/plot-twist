import type { CSSProperties } from "react";
import type { WorldId } from "@/lib/types";

/**
 * WORLD TONE: controlled, world-adaptive colour for the interface around artwork
 * --------------------------------------------------------------------------
 * Each world gets four curated colours, read from its own environment art
 * (not extracted at runtime, so they are stable, readable and identical on
 * the server and in the browser):
 *
 *   field  a light ground the art can sit on (page bands, captions)
 *   tint   a softer field for large areas next to the art
 *   accent the world's signature colour (hover lips, underlines, small marks)
 *   deep   a dark tone of the same hue (text on the field, night surroundings)
 *
 * All four pass AA against each other where text is involved: `deep` on
 * `field` and `tint` is at least 7:1. The interface still uses the shared
 * palette for controls; world tone only touches surfaces around pictures.
 */
export type WorldTone = { field: string; tint: string; accent: string; deep: string };

export const WORLD_TONE: Record<WorldId, WorldTone> = {
  // Sunlit meadows, blue sky, grey stone: meadow green with ochre warmth.
  "western-fantasy": { field: "#e9eccb", tint: "#f2f1d8", accent: "#829d57", deep: "#33461f" },
  // Brick, glass and street trees: lagoon teal and warm neutrals.
  modern: { field: "#d9e8e3", tint: "#eaf1ea", accent: "#559c9d", deep: "#1f4a4c" },
  // Vermilion halls under a clear sky: terracotta and ivory.
  "ancient-china": { field: "#f6dcc8", tint: "#faead9", accent: "#d56f4b", deep: "#6e2c19" },
  // Floating islands at golden hour: controlled lavender with warm light.
  otherworld: { field: "#e8def0", tint: "#f3ecf3", accent: "#8f78c0", deep: "#3d2f66" },
};

/** Neutral tone for when no world is known (server render, title screen). */
export const NEUTRAL_TONE: WorldTone = { field: "#f9ebcf", tint: "#fff6e4", accent: "#f1cb4b", deep: "#273c3d" };

export function toneFor(world: WorldId | null | undefined): WorldTone {
  return (world && WORLD_TONE[world]) || NEUTRAL_TONE;
}

/** CSS custom properties for a world, to spread into a `style` prop. */
export function worldToneStyle(world: WorldId | null | undefined): CSSProperties {
  const t = toneFor(world);
  return { "--world-field": t.field, "--world-tint": t.tint, "--world-accent": t.accent, "--world-deep": t.deep } as CSSProperties;
}
