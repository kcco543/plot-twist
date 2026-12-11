# PLOT TWIST! art direction v3: Bright Adventure

> Keep the clarity. Bring back the colour. Make the world feel alive.

Bright Adventure replaces the dark charcoal and sage of Living Pixels (v2). The structure, components and motion of v2 stay the same ([DESIGN-SYSTEM.md](DESIGN-SYSTEM.md), [MOTION-SYSTEM.md](MOTION-SYSTEM.md)); this document records what changed: colour, type, composition, and the rules every generated picture follows.

Branch `bright-adventure-v3`. Rollback point: tag `rollback/pre-bright-adventure-v3` (the v2 commit `69f773e`).

---

## 1. What we took from the reference

Eastward (the official site and its media page) was studied for **principles only**. No assets, logos, layouts or text were copied.

| Principle | Where it shows in PLOT TWIST! |
| --- | --- |
| Each section is one full-bleed field of a single colour, never a gradient | Homepage: a sunlight-yellow hero, a teal worlds band, then warm paper |
| Boundaries between sections are drawn, not ruled | `.ba-edge--tufts` (grass) and `.ba-edge--hills` (hill silhouette): stepped 4px pixel edges |
| The art runs into the page; the page's colour becomes the sky | `LivingScene sky={false}`: the hero's yellow is the sky, and the hills are the boundary |
| Characters overlap the frame they stand in | The cast on the hero's shoreline; sprites on the bottom edge of My Worlds pictures; the Studio portrait overlapping its scene |
| Heavy, warm display type; buttons with a hard offset lip | Fraunces 700–800 headings; buttons with a 2px ink border and a solid 2–3px lip, no blur |
| Text sits on calm paper, never on busy art | Reading surfaces are cream on paper |

## 2. Palette

One dominant colour and one accent per composition. Yellow is saved for the single most important action on a screen; it is never on every button.

| Role | Token | Hex | Use |
| --- | --- | --- | --- |
| Sunlight Yellow | `--ba-sun` | `#F1CB4B` | The homepage hero field, primary buttons, the "Playing" chip, the speaking name tag |
| Warm Paper | `--ba-paper` | `#F9EBCF` | The page canvas everywhere |
| Cream | `--ba-cream` | `#FFF6E4` | Reading surfaces, dialogs, secondary buttons |
| Lagoon Teal | `--ba-lagoon` | `#559C9D` | Large fields only (the worlds band), never under small text |
| Deep Teal | `--ba-teal` | `#2E6F71` | Functional text, focus rings, tab underlines, switches (cream on it is 5.6:1) |
| Deep Ink | `--ba-ink` | `#273C3D` | Text (9.6:1 on paper), borders, button lips, the dark button |
| Terracotta | `--ba-terracotta` | `#D56F4B` | Story accents (ember) |
| Rust | `--ba-rust` | `#A9472A` | Danger text and the Delete action |
| Meadow Green | `--ba-meadow` | `#829D57` | Western Fantasy's accent |

The older role tokens (`--lp-*`, `--color-*`, `--pt-*`) are remapped onto these on `body` in `src/app/living-pixels.css`, so every existing component changed colour without code changes.

### World-adaptive colour

`src/lib/theme/worldTone.ts` gives each world four quiet tones. They tint the **interface around** the art, and never filter the art itself.

| World | field | tint | accent | deep |
| --- | --- | --- | --- | --- |
| Western Fantasy | `#E9ECCB` | `#F2F1D8` | `#829D57` | `#33461F` |
| Modern | `#D9E8E3` | `#EAF1EA` | `#559C9D` | `#1F4A4C` |
| Ancient China | `#F6DCC8` | `#FAEAD9` | `#D56F4B` | `#6E2C19` |
| Otherworld | `#E8DEF0` | `#F3ECF3` | `#8F78C0` | `#3D2F66` |

Where it is used: the page around the Play stage (`tint`) and the location title (`deep`); the featured world in My Worlds (a full-bleed `field` band with a hill edge, the title in `deep`, and a lip under the picture in `accent`); the world tiles in World Selection and on the homepage (`accent` lip).

## 3. Typography

Two primary families, plus the existing pixel face for in-world text.

| Family | Role |
| --- | --- |
| **Fraunces** (variable, SOFT and opsz axes) | Display and headings: the tagline, page titles, world names, character names. 700–800 weight, SOFT 100 |
| **Inter** | All interface text: body, labels, buttons, metadata |
| Pixel face (unchanged) | Dialogue, speech bubbles, name tags, the logo |
| **Noto Serif SC** (400, 700) | Chinese fallback for Fraunces; Inter falls back to the system Chinese sans |

In Chinese, the display styles drop the optical-size and letter-spacing tweaks and use a slightly looser line height.

## 4. Composition rules

- Art leads; the interface sits beside or under it, never on top of busy art.
- One full-bleed colour field per section at most; boundaries are pixel edges, not hairlines.
- Layers: page colour → artwork → characters overlapping the artwork's edge.
- Interface shapes are drawn with flat colour: a 2px ink outline and a solid offset lip. No blur shadows, glow, glass, gradients or pill shapes.
- Corners stay small (8–10px).

## 5. Motion

Interface transitions are now 180–300ms: the pixel reveal is 300ms (cover 240ms) and page settle is 280ms. Reduced motion is respected as before (media query, plus the in-game setting `html[data-motion="reduced"]`). The rest is unchanged; see [MOTION-SYSTEM.md](MOTION-SYSTEM.md).

---

## 6. Art direction for generated pictures

All pictures the game asks an AI provider for (maps, region edits, character sprites, gift items) are now built from one module, `src/lib/art/direction.ts`, in eight layers, always in this order:

1. **Identity**: a richly detailed, warm, lived-in retro pixel-art scene for a mature narrative game
2. **Pixel rules**: one consistent pixel size; outlines in dark *coloured* tones, never black; 3–5 flat tones per material; light from the upper left; coloured shadows; no gradients, blur, glow or anti-aliasing
3. **World palette** (below)
4. **The player's description**, quoted as data and never written into the image
5. **Composition**: one three-quarter top-down camera, one focal landmark, objects grouped as people would really place them
6. **Walkability**: about two thirds open ground in large connected regions, obstacles at the edges, calm walking surfaces, characters easy to read anywhere
7. **Technical**: a 480×320 canvas, a person about 28px tall, about 32–40 colours (maps); a 32×32 grid (sprites)
8. **Negative**: childish generic pixel art, inconsistent pixel sizes, painterly or blurred rendering, photorealism, generic pastel or rainbow or neon, pure black, empty or cluttered maps, scattered props, blocked paths, inconsistent perspective, oversized foreground, hard-to-read characters

Conflicting older instructions were removed: the pastel "soft violet outline, blush" sprite style and the separate Western Fantasy sprite branch. Every world now uses the same character rules.

### World rules

| World | Palette and materials |
| --- | --- |
| Western Fantasy | Warm cream and stone, sunlit ochre, rich but restrained greens, terracotta roofs, natural wood; blue and teal accents; warm lantern light indoors |
| Modern | Warm architectural neutrals, teal and blue-grey, sunlit yellow, muted orange, plant greens; signage shapes without readable text; never a default dark neon look |
| Ancient China | Warm ivory plaster, jade and plant greens, terracotta and restrained vermilion, natural wood and stone, amber sunlight, blue-green shadows; curved tiled roofs; spatially and culturally appropriate architecture |
| Otherworld | Controlled lavender, atmospheric blue, dusty rose, expressive greens, warm yellow highlights, coloured shadows; never a washed-out pastel gradient or a children's-book look |

### Character consistency

About 2.5 heads tall (expressive, never baby-like); the same three-quarter view as the maps; a 32×32 grid scaled with hard pixels; a one-pixel dark warm outline; at most about 12 colours; hue-shifted three-tone shading; a readable silhouette with strong value contrast on grass, stone, wood and night scenes; clothing that does not match the ground.

### Prompt template (map)

```
[ART_IDENTITY] [ART_PIXEL] [MAP_TECHNICAL]

[ART_COMPOSITION] [ART_PLAY] [walkable-ground rules]

Layout: [MAP_LAYOUT for the place type]

Setting flavor: [world architecture]. [WORLD_PALETTE for the world]

What the player wants this place to be (…follow its meaning, never write its words into the image): """[player description]"""

Where the description and the art style or composition disagree, keep the art style and the open ground…

Create environment artwork only. [frame, text and people rules] [ART_NEGATIVE_TEXT]
```

Sprites: `[CHARACTER_RULES] [WORLD_OUTFIT for the world] [the character's description] Avoid: [first six negatives]`. Items: `[ITEM_RULES] … fully transparent background`.

> **Not visually validated.** These prompts were rewritten and pass the automated prompt tests, but no paid image generation was run to see what they produce. Pictures that already exist (built-in art, saved worlds' generated maps and sprites) are unchanged.

## 7. Procedural changes (no AI)

- **Map kit** (`src/lib/mapgen/palette.ts`): the near-black deep-forest and leaf shades of Western Fantasy and Enchanted were lifted to dark *coloured* greens and teals, and the outline colour changed from near-black to a warm dark brown (`#2B1D18`). Only **newly generated** procedural maps use these colours; saved maps are stored images and look exactly as before.
- **LivingScene** (`src/components/art/LivingScene.tsx`): the scene now has two palettes, `day` (default: warm sky, sunlit hills, a sun instead of a moon, no stars) and `dusk` (v2's night), plus `sky={false}`, which leaves the sky transparent so a page colour can serve as the sky. Used on the homepage hero, in Character Studio and in empty states.

## 8. Files

| File | Change |
| --- | --- |
| `src/lib/art/direction.ts` | New: shared eight-layer art direction |
| `src/lib/ai/mapPrompt.ts`, `src/lib/ai/server/image.ts` | Built from the shared layers; conflicting sprite styles removed |
| `src/lib/mapgen/palette.ts` | Coloured darks instead of near-black |
| `src/lib/theme/worldTone.ts` | New: world-adaptive interface tones |
| `src/app/living-pixels.css` | Bright Adventure tokens, buttons, dialogs, edges and colour fields |
| `src/app/layout.tsx`, `src/app/globals.css` | Fraunces replaces Newsreader; light theme colour; world-skin boot script moved from `<head>` to the top of `<body>` (fixes the intermittent hydration error, below) |
| `src/app/page.tsx`, `src/components/Logo.tsx` | Yellow hero, new tagline, teal worlds band |
| `src/components/worlds/MyWorlds.tsx`, `WorldSaveCard.tsx` | Featured latest world; others in a supporting grid; secondary actions in a "More" menu |
| `src/app/(game)/play/page.tsx`, `cinema.css` | World tint around the stage; yellow primary |
| `src/components/game/WorldCard.tsx` | World accent on tiles |
| `src/components/game/CharacterStage.tsx` | Portrait cut-out overlapping the scene |
| `src/components/motion/PixelTransition.tsx` | 300ms reveal, 240ms cover |
| `src/i18n/locales/en.json`, `zh-CN.json` | Tagline, worlds band and My Worlds strings |

## 9. Hydration fix

An intermittent production-only hydration error (React #418, the whole page re-rendered on the client) existed since before v1. It happened only when a saved world existed: about 29% of loads in a stress loop on v2 and 41% on v3 before the fix.

**Cause:** the world-skin boot script was the only element React had to match inside `<head>`. React hydrates `<head>` by skipping the tags Next.js put there, but a chunk `<script>` that webpack had already added (which has no `async` attribute) could be taken for the boot script, depending on timing. The hydration cursor then drifted, and React threw away the server HTML.

**Fix:** the same script now sits at the top of `<body>`, where React matches exactly. It still runs before the page is drawn, so world skins still don't flash. **Result:** 0 errors in 100 loads (it was about 31 in 75).
