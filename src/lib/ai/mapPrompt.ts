import type { EnvironmentTypeId, WorldId } from "@/lib/types";
import { HOUSE_STYLE, WORLD_DIRECTIONS } from "./stylePrompts";

/**
 * MAP ART DIRECTION — original low-poly world dioramas
 * (shared: the server sends it to the image service; the Map Lab shows the
 * exact same text, so what you read there is what the model receives)
 * --------------------------------------------------------------------------
 * Every generated map uses ONE fixed house style (MAP_STYLE) and ONE set of
 * composition rules (MAP_COMPOSITION). The player's description decides what
 * is in the map; the environment type decides the layout; the world adds a
 * palette and architecture flavour. None of them can change the style.
 *
 * The map is rendered at full image resolution. Gameplay geometry uses the
 * equivalent 480×320 reference grid; about two thirds of the picture is
 * open, walkable ground. Legacy maps retain their art style during edits.
 */
export const MAP_STYLE = [
  HOUSE_STYLE,
  "Camera: fixed orthographic three-quarter aerial view, elevation 55 degrees above ground, yaw about 30 degrees. No horizon, no vanishing point, no perspective lens. Show rooftops and ground, with consistent parallel axes throughout the image.",
  "Create a full landscape gameplay map, not a floating island prop or decorative miniature. Show several connected spaces at once, enough for exploration, conversation and object interaction. Standing characters would measure about one fifteenth of the image height; doors should accommodate them, paths at least two character widths wide. Use full native resolution, fine materials, detailed architectural silhouettes, roof trim, stone joints, small plants and coherent shadows.",
].join(" ");

export const MAP_COMPOSITION = [
  "Design a legible connected layout with a central meeting area, branching paths, secondary activity zones, at least two routes between major landmarks when appropriate, and room for 6 characters. Approximately 60 percent unobstructed ground, not empty repetitive fields. Vary terrain through deliberate clusters of scaled objects, garden beds, steps and material transitions.",
  "Include 3 to 5 distinct landmarks and 5 to 8 interactive props with accessible space in front of them, such as benches, doors, tables, fountains, chests or machines. Keep silhouettes clear and obstacles distinguishable from walkable paths. No overlapping foreground canopies or walls that hide playable ground; cut away front walls and roofs in interiors.",
  "Fill the entire 3:2 frame with continuous terrain extending beyond the edges. No floating platform border, no empty margin, no sky, no map legend, no text, no grid overlay. Never draw people, even when requested; the game overlays its own characters. Consistent camera across every prop, no inconsistent frontal views.",
].join(" ");

export const MAP_RULES = "No letters, numbers, labels, UI, watermarks, characters or animals. No pixel-art treatment, primitive cubes, cramped single room, disconnected inaccessible areas, or extreme perspective. Keep readable geometry and polished lighting.";

/** How each environment type is laid out. Keys match EnvironmentTypeId. */
export const MAP_LAYOUT: Record<EnvironmentTypeId, string> = {
  interior: "Layout: a connected indoor cutaway suite (no roofs or foreground walls): multiple room zones, visible doorways, corridors, furniture arranged into distinct activity areas and a broad central floor.",
  street: "Layout: a town square or wide street: a connected network of streets and a broad paved plaza, building fronts with doors along the top edge and maybe one side, market stalls, a well and benches or crates at the edges.",
  wilderness: "Layout: open nature: several connected clearings with branching wide dirt paths, trees and bushes grouped along the edges, landmarks such as a pond, rock formations and an old tree.",
  ruins: "Layout: gentle overgrown ruins: several connected open stone courtyards, broken walls and fallen columns around its edges, a few patches of moss and flowers. Melancholy but warm, never scary.",
  dreamscape: "Layout: a dreamlike place: several broad connected floating terraces with flat open ground, joined by broad paths or bridges, a few glowing flowers and crystals grouped at the edges.",
};

/** Light world flavor. Same style for every world; only the architecture and props change. */
export const MAP_WORLD: Record<WorldId, string> = {
  "western-fantasy": "Setting flavor: a storybook fantasy village with timber-framed cottages, stone wells and lanterns. Palette: warm greens, honey ochre, terracotta roofs, warm grey stone.",
  modern: "Setting flavor: a cozy small modern neighborhood with cafés, potted plants, bicycles, vending machines and string lights. Palette: warm brick, sage green, cream paving, teal accents.",
  "ancient-china": "Setting flavor: an ancient Chinese courtyard town with curved tiled roofs, red lanterns, moon gates, bamboo and stone bridges. Palette: vermilion, jade green, warm grey tiles, pale stone.",
  otherworld: "Setting flavor: an otherworld with amethyst crystal formations, floating islands, surreal geometric architecture and luminous turquoise accents. Palette: violet, deep indigo, orchid, turquoise.",
};

export function mapPrompt(opts: { description: string; type: EnvironmentTypeId; world: WorldId | null }): string {
  const description = opts.description.trim().replace(/\s+/g, " ").slice(0, 600);
  return [
    MAP_STYLE,
    MAP_COMPOSITION,
    MAP_LAYOUT[opts.type],
    opts.world ? WORLD_DIRECTIONS[opts.world] : "",
    `What the player wants this place to be (it may be written in Chinese or English; follow its meaning, never write its words into the image): """${description}"""`,
    "Where the description and the art style or composition disagree, keep the art style and the open ground, and adapt the content to them (fewer, larger things rather than many small ones).",
    MAP_RULES,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/**
 * REGION EDIT
 * Used when the player selects part of a generated map and asks for a change
 * there. The image service receives the whole map plus a mask, and this text.
 * The same house style is repeated so the new part can't drift from the rest.
 */
export const MAP_EDIT_CONSISTENCY = [
  "This is a local edit of an existing game map. Only repaint the masked (transparent) area; everything outside it must stay exactly as it is.",
  "The repainted area must look like it was always part of this same map: if the source is pixel art, match the same pixel size and grid; if it is low-poly geometry, match the faceted materials and crisp silhouettes. Match its perspective, palette, lighting and outline treatment.",
  "Blend seamlessly into the surrounding pixels at the edges of the area: continue paths, grass, walls, water and ground textures across the border so no seam or box is visible.",
  "Keep the scale of new objects consistent with nearby buildings, trees and props, and keep walkable ground open: add fewer, larger things rather than many small ones.",
].join(" ");

export function mapEditPrompt(opts: { instruction: string; description?: string; type?: EnvironmentTypeId | null; world?: WorldId | null }): string {
  const instruction = opts.instruction.trim().replace(/\s+/g, " ").slice(0, 300);
  const description = (opts.description ?? "").trim().replace(/\s+/g, " ").slice(0, 600);
  return [
    MAP_EDIT_CONSISTENCY,
    `The change the player wants in this area (it may be written in Chinese or English; follow its meaning, never write its words into the image): """${instruction}"""`,
    description ? `For context, the whole map shows: """${description}"""` : "",
    opts.world ? MAP_WORLD[opts.world] : "",
    "Maintain the source image’s exact art style; do not turn an existing pixel-art map into a low-poly map or vice versa.",
    "Where the requested change and the art style disagree, keep the art style and adapt the change to it.",
    "Absolutely no text, letters, numbers, labels or watermarks. Do not add a frame, border or UI.",
  ]
    .filter(Boolean)
    .join("\n\n");
}
