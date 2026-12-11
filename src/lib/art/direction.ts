import type { WorldId } from "@/lib/types";

/**
 * PLOT TWIST! ART DIRECTION: one source for every picture the game asks for
 * --------------------------------------------------------------------------
 * Maps, region edits, character sprites and gift items are all built from the
 * same eight layers, always in this order:
 *
 *   1. IDENTITY      what kind of game this is, the feeling of the whole look
 *   2. PIXEL         how pixels are drawn (grid, outlines, shading, light)
 *   3. THEME         the world's palette and material language (WORLD_PALETTE)
 *   4. DESCRIPTION   the player's own words, quoted as data (added by callers)
 *   5. COMPOSITION   camera, perspective, focal point, grouping
 *   6. PLAY          walkability and readability of characters
 *   7. TECHNICAL     canvas size and scale (per asset type)
 *   8. NEGATIVE      what must never appear
 *
 * The rules describe "Bright Adventure": luminous, warm, lived-in retro pixel
 * art for a mature narrative game, with coloured shadows instead of black.
 * Change a rule here and every pipeline follows; never append a contradicting
 * sentence to one prompt only. The deterministic map kit uses the same rules
 * as colour ramps (lib/mapgen/palette.ts), not as text.
 */

/** 1. Global visual identity. */
export const ART_IDENTITY =
  "An original, richly detailed retro pixel-art scene for a mature narrative adventure game: warm, lively and carefully art-directed, with luminous environmental colour, controlled saturation and expressive but harmonious palettes. It should feel like a believable, lived-in place where characters live, meet and develop stories, and like one cohesive original game rather than an unrelated AI illustration.";

/** 2. Pixel-art rendering rules (shared by environments, characters and items). */
export const ART_PIXEL = [
  "Pixel rendering: hard square pixels of one consistent effective size across the whole image, shapes built from deliberate pixel clusters, no detail smaller than one pixel.",
  "Outlines: selective one-pixel outlines in a dark, warm, coloured tone (deep brown, plum or teal-ink depending on the material), never pure black; softer outlines in a darker shade of the local colour on ground details and distant scenery.",
  "Light and shading: three to five flat tones per material with crisp steps, light from the upper left, bright highlights used selectively, warm midtones, and coherent cool or coloured shadows (teal, blue-violet, warm umber) instead of grey or black. Cast shadows are solid shapes to the lower right. No gradients, no blur, no airbrush, no glow, no soft brush strokes, no anti-aliasing, no dithering noise.",
].join(" ");

/** 3. Theme-specific palette and material language. Same rendering for every world; only colour and architecture change. */
export const WORLD_PALETTE: Record<WorldId, string> = {
  "western-fantasy":
    "Palette: warm cream and stone, sunlit ochre, rich but restrained greens, terracotta roofs, natural wood, with blue and teal accents and warm lantern light indoors. Blue-white marble may stay blue-white, tied in by green planting, coloured shadows and warm accents.",
  modern:
    "Palette: warm architectural neutrals, teal and blue-grey, sunlit yellow, muted orange, rich plant greens; shop signage shapes may add colour but carry no readable text. Daytime and evening scenes stay warm; never default to a dark neon cyberpunk look unless the description asks for it.",
  "ancient-china":
    "Palette: warm ivory plaster, jade and plant greens, terracotta and restrained vermilion, natural wood and stone, amber sunlight, blue-green shadows. Keep the architecture spatially and culturally appropriate.",
  otherworld:
    "Palette: carefully controlled lavender, atmospheric blue, dusty rose and soft but expressive greens, lit by warm yellow highlights with coloured shadows. Imaginative and visually sophisticated, never a washed-out pastel gradient or a simple children's-book look.",
};

/** 5. Scene composition and perspective (environments). */
export const ART_COMPOSITION =
  "Composition: one consistent three-quarter top-down camera for every building, prop and tree; coherent object scale and readable spatial relationships; one intentional focal point (a landmark) and a clear foreground / background relationship. Environmental storytelling comes from carefully grouped objects placed where people would really put them, not scattered at random.";

/** 6. Walkability and gameplay readability. */
export const ART_PLAY =
  "Play: balance detail with clearly defined open areas for characters to walk and talk; floors and paths are readable, calmer and lighter than the obstacles around them; characters standing anywhere on the ground must stay easy to read.";

/** 8. Negative constraints. Used as a negative-prompt field where an API offers one; otherwise appended as text. */
export const ART_NEGATIVE = [
  "childish generic pixel art",
  "coarse or inconsistent pixel sizes, mixed resolutions",
  "blurred, painterly or airbrushed rendering, anti-aliasing, gradients, glow",
  "photorealistic textures",
  "generic pastel fantasy, excessive rainbow colours, uncontrolled neon",
  "pure-black shadows or outlines",
  "empty, uninteresting maps or excessive clutter",
  "randomly scattered props, blocked pathways, unreadable floor planes",
  "inconsistent architectural perspective, overly large foreground objects",
  "artwork that makes characters hard to read",
];

export const ART_NEGATIVE_TEXT = `Avoid: ${ART_NEGATIVE.join("; ")}.`;

/** Character sprites: the rules every new sprite follows, whatever the world. */
export const CHARACTER_RULES = [
  "Character rules: one full-body character, about 2.5 heads tall (expressive, never baby-like), standing in the same three-quarter view as the maps, drawn as if on a 32 by 32 pixel grid and scaled up with hard square pixels.",
  "A one-pixel dark warm outline around the silhouette (never pure black), at most about 12 colours, three-tone hue-shifted shading lit from the top-left: warm highlights, coloured (not grey) shadows.",
  "A clear, readable silhouette with strong value contrast so the character stands out on grass, stone, wood floors and night scenes alike; clothing colours give personality without matching the ground.",
].join(" ");

/** Inventory items and keepsakes. */
export const ITEM_RULES =
  "Item rules: one small object drawn as if on a 32 by 32 pixel grid and scaled up, large clean pixel clusters, a one-pixel dark warm outline (never pure black), at most about 10 colours, three-tone shading lit from the top-left with warm highlights and coloured shadows.";

/** How a sprite's outfit sits in each world. */
export const WORLD_OUTFIT: Record<WorldId, string> = {
  "western-fantasy": "fits a storybook western-fantasy adventure (tunics, cloaks, leather boots and belts)",
  modern: "fits a warm, lived-in modern town",
  "ancient-china": "fits an ancient-Chinese courtyard town",
  otherworld: "fits an imaginative world of floating islands",
};
