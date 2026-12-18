# Living Planet — homepage asset sources
- Wordmark: cropped from the author's supplied `1-01.webp` mockup, black lettering isolated from the gray artboard. Only the lettering is included, not the design screenshot.
- Planet: original low-poly icosphere mesh with seeded land, sea, terrain and miniature trees, houses and mountains, lit with matte directional shading (`src/lib/planet/renderer.ts`); no purchased or downloaded model, texture or shader.
- Inhabitants: existing project-owned 32×32 characters and animation-frame system, reused from `public/assets/characters` and `src/lib/sprites/frames.ts`.
- Additional asset libraries for the next iteration (not included in this build):
  - Poly Haven, CC0 texture/HDRI/model library: https://polyhaven.com/ (fabric and studio lighting).
  - Quaternius Ultimate Space Kit, CC0: https://quaternius.com/packs/ultimatespacekit.html (planet models, spacecraft, props).
  - Quaternius Ultimate Animated Character Pack, CC0: https://quaternius.com/packs/ultimatedanimatedcharacter.html (animated 3D characters).
  - Dela Gothic One, SIL OFL: https://github.com/google/fonts/tree/main/ofl/delagothicone (alternative headline typeface only, not bundled).
- No third-party runtime dependency was introduced. Saved-world globes use the actual save theme and stable ID as a seed. They are symbolic miniatures, not a reproduction of the user’s saved map. The example satellite appears only when there are no saves.
  - Poly Haven Polar Fleece (soft nap): https://polyhaven.com/a/polar_fleece
  - ambientCG Fabric 001 (woven cloth, CC0): https://ambientcg.com/view?id=Fabric001

## Typographic planet
- New cut wordmark and repeated type texture are original lettering rasterized from Dela Gothic One (Google Fonts; SIL OFL 1.1). Source: https://github.com/syakuzen/DelaGothic ; license: `public/assets/ui/DelaGothicOne-OFL.txt`. The top logo slices only TWIST along a diagonal, then offsets its two portions.
- The type wordmark is mapped by original longitude/latitude projection onto a rotating sphere, not rotated as a flat image. No reference image or existing festival logo has been copied.
- The colourful demo and saved-world globes use original procedural meshes, now including deciduous trees, tiny flower patches and house facade details. The new visitor's sandbox demo globe retains the animated pixel cast.
