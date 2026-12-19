/** Screen-space orbit of four saved worlds around the central globe.
 * The ellipse stays outside the central disc; the changing depth drives scale. */
export function galaxySlot(slot: number, yaw: number) {
  const starts = [-2.38, 2.38, -.76, .76];
  const a = starts[slot % starts.length] + yaw;
  const depth = Math.sin(a);
  return { x: 50 + 36 * Math.cos(a), y: 50 + 35 * Math.sin(a), depth,
    scale: .88 + .12 * (depth + 1) / 2 };
}
export function wrapYaw(yaw: number) {
  return ((yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
}
export function clampFloat(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

/** One gentle revolution every 96 seconds of visible animation time. */
export const ORBIT_PERIOD_MS = 96_000;
export function advanceOrbit(phase:number, elapsedMs:number) {
  return wrapYaw(phase + Math.max(0, Math.min(100, elapsedMs)) * 2 * Math.PI / ORBIT_PERIOD_MS);
}
