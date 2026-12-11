# PLOT TWIST! motion system: Living Pixels (v2)

> Rich in behaviour, restrained in appearance.

Motion in PLOT TWIST! comes in two kinds:
- **Interface motion** is smooth and short.
- **Anything drawn in pixels** moves in steps, like sprite animation.

Nothing animates just to decorate. Each movement tells the player that something arrived, was chosen, opened, or is alive.

No animation library was added. Everything is CSS keyframes and transitions, plus two small canvases (the living scene and the pixel transition).

---

## 1. Where it lives

| Piece | File |
| --- | --- |
| Tokens, keyframes and utilities | `src/app/living-pixels.css` §1 and §8 |
| Pixel transition | `src/components/motion/PixelTransition.tsx` (mounted once in `app/layout.tsx`) |
| Text reveal | `src/components/motion/TextReveal.tsx` |
| Living illustrations | `src/components/art/LivingScene.tsx`, and the world lights in `WorldCard.tsx` |
| Page arrival | `src/app/template.tsx` (`.lp-page-in`) |
| Location change in Play | `FadeCurtain` in `src/components/explore/TravelUI.tsx` |

---

## 2. Timing tokens

| Token | Value | Use |
| --- | --- | --- |
| `--dur-press` | 100ms | Button press (1px settle), slider handle |
| `--dur-hover` | 150ms | Hover colour and border, tile lift |
| `--dur-menu` | 220ms | Menus, popovers, disclosure sections, backdrop fade |
| `--dur-dialog` | 300ms | Dialog rise, phone bottom sheet |
| `--dur-page` | 280ms | Page content settling, collection stagger |
| `--dur-pixel` | 300ms | Pixel transition reveal (cover: 240ms) |
| `--dur-story` | 760ms | Each word of a title, tagline or character name |
| Ambient loops | 4–60s | Breathing 4.2s, world lights 5.5s, clouds about 60s |

Easing:
- `--ease-out` `cubic-bezier(0.22, 1, 0.36, 1)` for everything that arrives
- `--ease-in-out` for movements that go both ways
- `steps()` for pixel art: sprites, lights, logo, transition

No compulsory waits: nothing blocks input, and dialogue can always be revealed at once (the existing Dialogue speed setting, or tap or click the line).

---

## 3. Living illustrations

Only a few things move in a scene at once:

| Element | Behaviour | Rate |
| --- | --- | --- |
| Clouds | Two pixel clouds drift left to right | About 60s per crossing |
| Stars | Each one is occasionally dim for a frame | Stepped |
| Village windows | Warm; now and then one flickers | Rare |
| Lake | Short highlight dashes slide along the water | Slow |
| Lamp | The halo breathes; rarely it stutters | 8s cycle |
| Reeds | They lean together during a gust | A few seconds on, a few off |
| Fireflies | Wander, blink, and **drift away from the pointer** | Continuous, slow |
| Cast | Breathes (1px, stepped) and **turns to look at the pointer** | 4.2s |
| Character Studio actor | **Hops** (2–3px over 5 frames) when selected | Once |
| World tiles | Three or four lights per picture switch on for a beat | 5.5s, staggered |

The living scene draws at **12 fps** (stepped, like the sprites). It pauses when it is off-screen (IntersectionObserver) or the tab is hidden.

---

## 4. Pixel transition: the one transition

One gesture for every change of place:

- **Arrival** (every route change): the window starts covered in `--lp-canvas` squares, about 22 across, never smaller than 28px. They clear in a diagonal sweep (top-left to bottom-right, 70% position and 30% random, so the edge is ragged) in **8 visible steps over 300ms**.
- **Departure** (`pixelCover()`): the same squares fill in over 240ms before an important jump. It is used for **Play the demo**, **Continue**, and **moving between locations in Play**.

Underneath, the new screen's content settles 8px upward over 280ms (`.lp-page-in`).

Because the cell size, direction and step count never change, going home, entering the game, changing world or walking through a door all read as the same motion.

Safety: if no navigation follows a cover, it reveals itself after 1.4s, so the window can never stay black.

---

## 5. Typography motion

`TextReveal` shows each word rising 0.35em out of a 3px blur, 45ms apart, over 760ms. Chinese is revealed in two-character groups.

It is used for:
- page titles (every `ScreenHeader`)
- the title tagline
- the character's name on the Studio and Library stage (it re-reveals when you choose someone else)

Screen readers get the plain sentence. No bouncing, spinning, glitching or per-letter effects. Dialogue keeps its existing typewriter, which can be skipped by tapping and adjusted in Settings.

---

## 6. Micro-interactions

| Interaction | Motion |
| --- | --- |
| Button press | 1px downward settle, 100ms |
| Hover (pointer devices only) | Background and border, 150ms. Tiles lift 2px and their art regains full colour. |
| Selection | Sage ring or underline appears, 150ms |
| Collections (worlds, saves, environment types, home actions) | Items arrive in sequence: 50ms apart, 400ms each, 300ms at most |
| Disclosure (`Section`, `details`) | Content fades in and drops 4px, 220ms; the chevron turns 90° |
| Dialog | Rises 8px from 98.5% scale, 300ms; the scrim fades in 220ms. Phones: slides up as a sheet. |
| Menus and popovers | 4px drop from 98% scale, 220ms |
| Logo | On hover the "!" tips over in 3 steps: the smallest plot twist |
| Status messages | Arrive with the page-in motion |

There are no hover-only interactions: every hover effect is cosmetic, and all actions are tap targets of at least 44px.

---

## 7. Reduced motion

With `prefers-reduced-motion: reduce`, or the in-game **Reduce motion** setting (`html[data-motion="reduced"]`):

- The pixel transition is skipped (both cover and reveal).
- Text reveal, page-in, stagger, breathing, dialog rise and disclosure animations become instant.
- The living scene draws **one still frame**: clouds parked, lights steady, no fireflies wandering.
- World lights stay on, without blinking.
- The Play curtain appears without a transition.
