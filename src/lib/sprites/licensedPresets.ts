import data from "./licensedPresetsData.json";
export const LICENSED_ATLAS = "/assets/licensed/ninja-adventure/walking.png";
export const LICENSED_PRESETS = data;
export type LicensedPreset = (typeof LICENSED_PRESETS)[number];
export type SpriteDirection = "down" | "up" | "left" | "right";
export const DIRECTION_COLUMN: Record<SpriteDirection, number> = { down: 0, up: 1, left: 2, right: 3 };
export const getLicensedPreset = (id: unknown) => LICENSED_PRESETS.find(p => p.id === id);
export function movementDirection(dx: number, dy: number): SpriteDirection {
  return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? "left" : "right") : (dy < 0 ? "up" : "down");
}
