# PLOT TWIST! design system: Living Pixels (v2)

> **v3 update:** colour, type and generated-art rules changed in [BRIGHT-ADVENTURE.md](BRIGHT-ADVENTURE.md). Structure, components and motion below still apply.

> Rich illustrations. Quiet interfaces. Meaningful motion.

Living Pixels is the one visual language for every PLOT TWIST! screen: the title cover, World Selection, Character Studio, World Builder, Map Lab, Play, the Journal, the Character Library, My Worlds, Settings and every dialog. It replaces the "Pastel daylight" system ([DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), kept only for its pixel-art asset standards).

**Where it lives**

| Piece | File |
| --- | --- |
| Tokens and component styles | `src/app/living-pixels.css` (loaded after `globals.css`, applies to every screen) |
| Play-only extras | `src/app/(game)/play/cinema.css` |
| Living illustration | `src/components/art/LivingScene.tsx` |
| Pixel transition | `src/components/motion/PixelTransition.tsx` |
| Text reveal | `src/components/motion/TextReveal.tsx` |
| Shared components | `src/components/ui/*` (Section, EmptyState, Modal, Tabs, Choice, Field, PixelButton…), `ScreenHeader.tsx`, `AppBar.tsx`, `Logo.tsx` |

Motion has its own document: [MOTION-SYSTEM.md](MOTION-SYSTEM.md).

---

## 1. Principles taken from the references

The references were studied for principles. Nothing was copied: no assets, branding or layouts.

| Reference | What we took | Where it shows |
| --- | --- | --- |
| Agentframe (React Bits Pro template, live preview) | A detailed landscape as the hero, with restrained type laid over it. Strong contrast between rich imagery and a calm, minimal UI. | Title cover: full-bleed living scene, left-aligned wordmark, two actions. |
| Ponpon Mania (case study on Codrops; the live site only reached its loader in our test browser) | Illustration carries the story. A mostly neutral base, with colour saved for key moments. Elements react softly to the pointer. | Neutral interface, colourful art only; ember accent only for story moments; fireflies avoid the pointer and the cast turns to look. |
| Jonas Reymondin portfolio (Codrops) | One strict grid, one typeface family for the UI, a restrained palette where the work supplies the colour, a single motion vocabulary. | One content grid, Inter for all UI, sage as the only interface accent, one transition. |
| Codrops Pixel Transition demo (inspected live) | A square-cell mask that sweeps the screen in steps, with ragged edges. | `PixelTransition`: a diagonal sweep with 30% randomness, 8 steps. |
| Motion Primitives (Text Effect, Morphing Dialog) | Text arriving word by word with a soft blur. Dialogs that grow from where they open. Short, functional durations. | `TextReveal`, dialog rise, menu pop. |
| Eastward (craft reference only) | Atmospheric lighting, environmental storytelling, consistent sprite scale. | LivingScene: dusk light, lit windows, a lamp with a dithered halo, every pixel the same size. |

Felicity Ingram, Lily Oglesby and Nodate were secondary reading. From them we took negative space and image-led composition: collections are pictures first, with text underneath.

---

## 2. Colour

**One default theme: dark.** The illustrations are colourful pixel art, and a quiet neutral canvas lets them glow. No page switches to a light background. Light mode is not offered; it would be a variant of the same tokens.

| Token | Value | Use |
| --- | --- | --- |
| `--lp-canvas` | `#161816` | Page background |
| `--lp-surface` | `#1e211f` | The one level of raised surface (dialogs, stage captions) |
| `--lp-raised` | `#262a27` | Hover, selected list rows, segmented choice |
| `--lp-line` | `#2f332f` | Hairlines: every divider and border |
| `--lp-line-strong` | `#41463f` | Button outlines, hovered borders |
| `--lp-text` | `#edebe4` | Primary text |
| `--lp-text-soft` | `#bdbfb7` | Body copy, secondary text |
| `--lp-text-mute` | `#92968f` | Metadata, captions, eyebrows |
| `--lp-text-faint` | `#6d716a` | Disabled, placeholders |
| `--lp-sage` | `#a3ae90` | **The only interface accent:** primary button, selection, focus ring, active tab |
| `--lp-ember` | `#d9a66b` | **Story moments only:** twists, relationship changes, lit windows and lamps in art |
| `--lp-danger` | `#e2a48f` | Destructive actions, sync errors |

Contrast on `--lp-surface`: text 13.3:1, soft 8.6:1, mute 5.1:1, sage 6.6:1. All pass WCAG AA for body text.

**World colour stays in the art.** World skins still write their colour tokens on `<html>`, but Living Pixels redefines them on `<body>`. The interface stays neutral in every world, while the maps, backdrops and sprites keep their own palettes.

The old pastel tokens (`--color-pink`, `--color-butter`…) still exist, because about 140 components use them. They are now mapped onto the neutral scale, so every existing component follows the system without being rewritten.

**Not used:** pastel gradients, lavender, candy fills, glow, glassmorphism or backdrop blur.

---

## 3. Typography

| Role | Face | Where |
| --- | --- | --- |
| Brand | Silkscreen (pixel) | The **PLOT TWIST!** wordmark only (`Logo`) |
| Interface | Inter, falling back to Noto Sans SC | Every label, button, form, heading and navigation item |
| Story | Newsreader, falling back to Noto Serif SC | World names, character names, the tagline, the Journal, story quotes |
| Pixel | Pixelify Sans | Inside the game world only: name tags, speech bubbles, map labels (`[data-camera-world]`, `.lp-pixel`) |

**Scale**

| Class | Size and weight | Use |
| --- | --- | --- |
| `.lp-eyebrow` | 12px, uppercase, 0.08em tracking, mute | One small kicker above a page title. The only capitalised voice. |
| `.lp-title` | 28–44px fluid, 600, −0.022em | Page title (one per screen) |
| `.lp-lede` | 17px, soft, 40rem max | The sentence under a title |
| `.lp-h2` | 18px, 600 | Section headings |
| Body | 16px, line height 1.55 (1.7 in Chinese) | Everything else |
| `.lp-meta` | 13px, mute | Metadata |

Rules:
- Hierarchy comes from **scale, weight and space**, not from containers, pills or text shadows.
- Uppercase and letter-spacing are removed from every old `.font-label` and `.uppercase`. Inline text shadows are disabled globally.
- **Chinese** follows the same hierarchy with taller line heights. The eyebrow gets 0.12em tracking, and italic is never faked (`html[lang=zh-CN] .italic` stays upright).

---

## 4. Space and layout

- **Spacing scale:** 4 / 8 / 16 / 24 / 32 / 48 / 64 / 96 px (`--sp-1` … `--sp-8`).
- **Content grid:** `.content-grid`, 72rem maximum width. Page gutters are 16px on phones, 24px from 640px and 48px from 1024px. Every block on a screen shares these edges.
- **Breakpoints:** 640px (`sm`), 1024px (`lg`), 1280px (`xl`). Below 1024px the side columns (cast list, library list) become horizontal swipe strips.
- **Corners:** 2px, 4px or 6px (`--r-1/2/3`). Pixel art supplies the shapes; the interface stays nearly square.
- **One level of containers.** A `.px-frame` inside a `.px-frame` loses its fill and keeps only a hairline. Sections are separated by hairlines and space, never by cards inside cards.
- **Page anatomy:** top bar (wordmark, steps, controls), world breadcrumb, eyebrow, title, lede, content, then a sticky bottom action bar (back on the left, the one primary action on the right).

---

## 5. Components

All share the same type, colours, hairlines and motion.

| Component | Look |
| --- | --- |
| **Primary button** (`PixelButton variant="primary"`) | Sage fill, dark text, 600 weight. At most one per view. |
| **Secondary button** (`secondary`, `accent`, `magic`, `calm`, `success`) | Transparent with a 1px outline. `accent` gets a sage outline. |
| **Text button** (`ghost`) | No border, soft text, raised background on hover |
| **Danger** | Ember-red outline and text |
| **Press / hover / focus** | Press: a 1px settle (100ms). Hover: raised background (150ms). Focus: 2px sage ring, 2px offset. |
| **Tabs** | Text with a hairline under the row. The active tab has a 2px sage underline. |
| **Segmented choice / radio** | Hairline outline; selected = sage outline on the raised background |
| **Switch** | Outline when off, sage fill when on |
| **Inputs** | `#121412` well, 1px line, 44px minimum height. Sage border on focus. |
| **Slider** | 2px hairline track with a sage fill and a 14px square handle (a pixel, not a candy) |
| **Section** (`ui/Section.tsx`) | A disclosure row: hairline, chevron, heading, and a count such as "2 / 4" on the right. Opens in 220ms. |
| **Dialog** (`ui/Modal.tsx`) | Surface with a 1px strong line and a plain title row. Rises 8px in 300ms over a 62% black scrim. A bottom sheet on phones. |
| **Notice** | A 2px left rule in sage (info) or danger, with small soft text |
| **Empty state** (`ui/EmptyState.tsx`) | A strip of the living dusk scene, a story-serif title, one sentence and the next step |
| **Loading** | Text with stepped dots (`LoadingDots`), in the same type |
| **Page heading** (`ScreenHeader`) | Eyebrow, then the title (TextReveal), then the lede |
| **Navigation** (`AppBar`) | Wordmark; numbered steps (01 World, 02 Cast…) with a sage underline on the current one; sync status, language and settings as quiet controls. Phones show "Step 2 of 4 · Cast" with a 4-segment hairline progress. |
| **Character preview** (`CharacterStage`) | The selected character standing in the living scene, with their name in the story serif and the world-version actions underneath |
| **Image tile** (`WorldCard`, `WorldSaveCard`, environment types) | 16:10 picture with a 1px line. Hover lifts it 2px; selected = 2px sage ring. Text sits below the picture, never on a card. |
| **Labels on art** | Dark translucent chip (`rgb(16 18 16 / .78)`), never a white sticker |

**Retired:** 9-slice pixel frames, nameplate tabs, sparkles and gems, the pixel divider, the scalloped bar edge, paper bands, offset candy shadows, "Placeholder" badges (now shown in development only), and world ambience particles over the interface.

---

## 6. Illustration rules

All artwork belongs to one universe:

1. **Whole-pixel scaling, nearest-neighbour.** One art pixel is always 2×, 3× or 4× screen pixels (`LivingScene.scaleFor`, `PixelStage` integer fit). Edges are never blurred.
2. **One pixel density per picture.** Sprites are drawn into the scene at 1 sprite pixel = 1 scene pixel, so characters never sit at a different resolution from the land they stand on.
3. **Sizes:** sprites 32×32, portraits 96×96, environments 320×192 (unchanged from the asset standard).
4. **Light:** dusk, coming from low on the right (the moon). Warm points (windows, lamps) are the only saturated warmth; everything else is desaturated teal-green and slate.
5. **Dithering, not gradients.** Sky bands meet on a one-pixel checker.
6. **Framing:** pictures are 16:10, in a 6px-radius frame with a 1px line. World art is shown slightly desaturated until hovered or selected.
7. **Existing and user-made art is untouched.** Custom portraits and sprites are drawn exactly as saved.

**The living scene** (`LivingScene`) is the house illustration: an original dusk landscape (moon, far hills, a hillside village, lake, near bank, the cast, a lamp post, reeds) drawn procedurally from a fixed seed. It appears on:
- the title cover (`variant="cover"`)
- the Character Studio and Library stage (`variant="strip"` with `actors`)
- every empty state

---

## 7. Screen-by-screen

| Screen | What changed |
| --- | --- |
| Title | Full-bleed living scene. Wordmark, story-serif tagline (revealed), Play the demo / Create a world / Continue; Library, My Worlds and Beta as quiet text links. No menu card, sparkles or pastel sky. |
| World Selection | Four identical picture tiles: name in serif, one-line blurb, tags and save count as metadata. A few lights twinkle in each world. Selection is a sage ring. |
| Character Studio | The stage (the character in the living scene, hopping in when selected) comes first, then the tabs. Identity is open; Inner life, Values & voice, Ties and Boundaries are collapsed with "n / m written" counts. Quiet cast list. |
| World Builder | The map preview takes the wide column, unframed, at 2×. The description and environment type sit in the narrow column. Map Lab and look-and-feel settings moved into **Advanced**. |
| Map Lab | Global styles only (it is the advanced tool). |
| Play | V1's minimal layout, now drawing on the global tokens. Location changes use the pixel transition instead of a black fade. |
| Journal | A chronological archive: a time column, the speaker, then the line in the story serif. Tabs use the shared underline style. |
| Character Library | Mirrors Studio: the same stage, the same list, the same empty state. |
| My Worlds | Picture tiles like World Selection, with the world name in serif and metadata in small mute text. |
| Settings, menus, dialogs | The shared dialog, choice and switch styles. |
