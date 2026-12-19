import type { Character } from "@/lib/types";

/** Paper-stage model uses one orthographic camera. Positive Z faces the viewer. */
export const PAPER_CANVAS = { size: 76, foot: 505 / 640 * 76 };
export type StageSize = { width: number; height: number };
type Pose = { y?: number; pose?: string | null; walking?: boolean };
export type ActorBounds = { halfW: number; top: number; bottom: number };
export function isPaperCharacter(c?: Character | null) {
  return !c?.art || !!c.art.avatar;
}
export function paperScale(size: StageSize, y?: number) {
  // Generated backgrounds are authored for smaller sprites; preserve their scale.
  if (size.width > 320 || size.height > 192) return 0.65;
  // The illustrated floor recedes into the distance. Keep the feet fixed
  // as actors grow gently towards the foreground, not as a screen-space zoom.
  return y === undefined ? 1 : Math.max(0.83, Math.min(1.05, 0.87 + (y - 140) * 0.004));

}
export function actorBounds(c: Character | null | undefined, a: Pose, size: StageSize): ActorBounds {
  if (!isPaperCharacter(c)) return { halfW: 16, top: 32, bottom: 3 };
  const s = paperScale(size,a.y);
  return { halfW: 18*s, top: (a.pose === "sit" && !a.walking ? 42 : 55)*s, bottom: 7*s };
}
export function projectPaper([x,y,z]: [number,number,number], facing=1): [number,number,number] {
  const yaw = -(facing < 0 ? -1 : 1) * Math.PI / 10;
  const elevation = Math.PI / 6;
  const near = x*Math.sin(yaw)+z*Math.cos(yaw);
  return [320+(x*Math.cos(yaw)-z*Math.sin(yaw))*210,
    505+(near*Math.sin(elevation)-y*Math.cos(elevation))*210,
    near*Math.cos(elevation)+y*Math.sin(elevation)];
}
