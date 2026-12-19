# PLOT TWIST! — Scenario art pipeline

## Setup

1. In Scenario, create an original reference collection. Use the prompts below to produce a single character, an exterior and an interior; approve the lighting, scale, palette and camera before producing other assets.
2. Follow [Build Isometric Tiles](https://help.scenario.com/articles/3103010885-Build-Isometric-Tiles): Create → Retouch, draw the ground and obstacle footprints, choose a model, generate, mask and refine locally, expand or repeat using the approved asset. See [gaming apps](https://help.scenario.com/articles/2974691727-scenario-apps-for-gaming) for 8-direction sprites and isometric tiles.
3. Start with Nano Banana 3, 2K landscape map (3:2), 1K square transparent character. Approve outputs first; 4K map is optional and subject to response size. For a consistent art collection, add an owned approved reference asset ID to SCENARIO_STYLE_ASSET_ID; custom model training is separate, optional future work.
4. For automated generation, a Scenario API-enabled plan, key and secret are needed. Use server-only Vercel environment variables IMAGE_PROVIDER=scenario, SCENARIO_API_KEY, SCENARIO_API_SECRET, SCENARIO_IMAGE_MODEL=model_google-gemini-nano-banana-3, SCENARIO_MAP_RESOLUTION=2K. Optionally set SCENARIO_PROJECT_ID and SCENARIO_STYLE_ASSET_ID. Keep existing text provider and set restricted beta image limits. Never commit credentials, never use NEXT_PUBLIC_ for keys. Redeploy preview, run connection check, then one paid test per feature.
5. The current implementation submits one job, polls, downloads PNG sprites/WebP maps, stores via existing save flow. It provides a transparent single-view 256px game sprite (not a rigged 3D mesh). Existing movement/selection works; sprite sheets and camera switching are follow-up features, not automated yet. Map walkability is estimated and must be checked with the existing editor. Mask edits are not supported by this provider adapter yet. User reference images uploaded with consent may remain in the Scenario account.

## 01 — Universal design direction (prepend to every prompt)

Create an original refined stylized low-poly 3D storybook RPG asset for PLOT TWIST!, a playful but sophisticated narrative sandbox. Handcrafted folded geometric forms with intentional medium-density faceting, elegant silhouettes, clean planar transitions and subtle bevels. Materials: matte painted wood, aged stone, woven cloth, ceramic, leather and foliage; believable material distinction using restrained color variation and soft contact shadows rather than photorealistic noise. Warm soft upper-left key light, cool ambient fill, consistent shadows and subtle ambient occlusion. Rich harmonious color, an editorial sense of composition, no oversaturated rainbow palette, heavy black outlines, artificial glow, plastic shine, overly basic primitives, pixel art, voxel effects, or photographic realism. Never reproduce existing game assets, logos or characters. All assets must share scale, color logic and lighting. Orthographic fixed camera with yaw 30 degrees and elevation 55 degrees above horizontal ground. Render crisp anti-aliased edges, preserve detail at small game scale.

## 02 — Primary map generation

Create a large playable landscape game level, aspect ratio 3:2, full-bleed native-resolution 2K or 4K view. Show multiple connected locations rather than a single decorative room; fixed orthographic camera 55 degrees above the ground and yaw 30 degrees, no horizon or vanishing point, no wide-angle distortion. Preserve consistent projected axes, building height, door width, furniture scale and ground plane. A standing character should occupy approximately 1/15 of the image height; paths must fit at least two characters side by side. Include a central social hub, branching routes, three to five distinct landmarks, several connected activity zones, and five to eight individually recognizable interactive props with clear approach space. About 60 percent walkable ground, contiguous and readable. Place dense foliage, solid architecture and water outside main paths. Distinguish walkable paving from obstacles; cut away roofs and near walls in indoor rooms. Add crafted details: roof tiles, seams, stone joints, awnings, planters, clustered flowers, furniture and environmental storytelling details. Keep walking surfaces visually quiet. Terrain reaches every frame edge with no platform outline, sky, frame, text, writing, characters, animals, compass, grid or UI. No giant foreground object occluding the play area. No duplicated objects in identical rows. Use the approved reference only for style, not exact layout.

### Theme variants (append one)

**Western Fantasy:** A medieval fantasy village at golden afternoon, interconnected market square, inn courtyard, stone fountain, narrow lanes opening into a meadow, bridge over a shallow stream, an old stone gate with ivy. Warm timber, ochre plaster, terracotta shingles, mossy stone and dark forest green, lanterns and folded market canvas. Charming lived-in craft, not generic castle clip art.

**Modern:** A walkable modern neighborhood, café terrace, corner bookstore, public plaza, apartments, small park, bus shelter, bicycle rack and tree-lined sidewalks. Brick, muted coral, cream concrete, sage planting, navy metal, teal accents. Contemporary architectural detailing, believable storefront proportions, no brand names or written signage. Clear crosswalks and entrances; no traffic blocking the play area.

**Ancient China:** A historical Chinese courtyard district with multiple courtyards, moon gate, winding stone path, covered corridors, white plaster walls, charcoal-grey curved tile roofs, red lanterns, bamboo planters, tea pavilion and stone bridge over a small canal. Jade, vermilion, warm limestone and restrained gold. Architectural elements should be culturally coherent, not mixed East Asian clichés. Cut away front walls where needed and preserve playable paths between courtyards.

**Otherworld:** A surreal dream garden with interconnected floating terraces extending beyond frame, crystalline arches, luminous turquoise streams, amethyst formations, origami-like flowers, sculptural bridges and small observatory terraces. Indigo, violet, dusty rose, muted turquoise, amber highlights. Magical unusual shapes but readable ground topology; keep bridges wide, entrances open and paths continuous. No void covering most of the frame.

## 03 — Indoor map variant

A playable cutaway dollhouse floor plan viewed from fixed orthographic elevation 55 degrees. Design four interconnected activity zones (entry, social area, quiet corner, and service area), with doors, corridors and a wide central aisle. Hide the roof and camera-near walls to fully reveal the floor. Keep furniture at believable scale and floor contact; distinguish tables, shelves, chairs, benches, plants, windows, light fixtures. Avoid frontal wall elevation, furniture floating, extremely large props, inaccessible corners or characters embedded in the background. Maintain coherent warm upper-left lighting and the approved environment palette.

## 04 — Character generation

Create a single full-body original playable character in the same refined low-poly style. Height 3.5 heads, clear torso, neck and separate limbs, expressive small eyes, identifiable hairstyle made of layered angular locks. Carefully construct clothing silhouette, collar, layered fabric, cuff, belt, seams, pockets, shoes and specific accessories. Preserve skin tone, hair color, approximate age, face and personality from an optional reference; no random identity changes. One neutral relaxed standing pose, arms slightly away from torso, both feet visible, coherent anatomy. Orthographic upper-left three-quarter view, camera elevation 55 degrees, yaw 30 degrees. Feet align with the ground plane, visible top of head and shoulders, no extreme foreshortening. Centered full-body square image, approximately 8 percent margin; transparent alpha background, no ground shadow, pedestal, scenery, props outside the body, text, logos, UI or extra characters. Use true PNG transparency. Match hair/clothing/colors to the player appearance description: [PLAYER APPEARANCE]. Translate Chinese meaning without adding text to image. Do not change the camera or visual system.

## 05 — Character directional sprite sheet (manual Scenario App)

Upload the approved base character to 8-Direction Sprite Generator. Make exactly eight aligned full-body views: south, southwest, west, northwest, north, northeast, east, southeast. Same 55-degree camera elevation, orthographic projection, scale, identity, anatomy, hair, clothing, palette, lighting, foot pivot and consistent padding. No overlapping frames, no text or grid lines, transparent background. Compare individual outputs before accepting; do not treat a generated sheet as automatically correct. For locomotion use a fixed 4 or 8-frame cycle per direction, lift alternating feet, counter-swing arms, preserve precise foot anchor and anatomy. Never change costume or face between frames. Export separate PNGs or an aligned sheet plus verified frame metadata. Automated importing and playback are future work.

## 06 — Modular terrain tile and prop set (manual Scenario App)

Create a seamless isometric 3:2 tile set with consistent projected diamond footprint, matching edge heights and exact camera axes. Use the same ground material and color as the approved map. Required modular pieces: grass, path, stone, water, transitions, inner and outer corners, junctions, stairs, bridge and doorway. Keep seams aligned with the base grid. Each tile isolated, transparent beyond its footprint; no text, labels, people, UI or extra decorative base. For props generate one object per image, same orthographic camera and lighting, stable ground contact, scale referenced to the character. Specify object footprint, interaction side and collision bounds separately in the game editor, not as rendered labels.

## 07 — Expand and retouch (manual)

Expand the image outward, preserving every original pixel, camera axes, scene palette and lighting. Extend paths logically into new interconnected areas, add new landmarks with coherent scale, and maintain open walkable ground. No artificial seam, abrupt material change, cloned buildings, or camera shift. For local edit: change only the selected region, preserve the rest exactly, align adjoining edges, paths and shadows. Review walkability after any edit.

## 08 — Acceptance checks

- Consistent fixed camera; no visible horizon, no mismatched face-on objects.
- Six characters have room to move, paths connect, props are reachable, walkable vs blocked surfaces are clear.
- Character transparency is real; silhouette and both shoes are intact. Review at actual stage scale.
- No watermarks, labels, rendered UI or borrowed named IP assets.
- Inspect actual map and sprite in desktop/mobile preview. A high-resolution image alone is not a large simulated 3D world.
- Start with one generated map and one character; verify API errors, credit use and reload persistence before enabling for public visitors.

References: [Scenario API quickstart](https://docs.scenario.com/get-started/documentation/quick-start-guide/step-3-generate-your-first-image-text-to-image), [Google image model parameters](https://docs.scenario.com/get-started/generation/third-party-model-generation/third-party-model-generation-google), [asset download](https://docs.scenario.com/get-started/documentation/content-delivery-network-cdn).
