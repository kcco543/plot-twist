import type { CSSProperties } from "react";

/**
 * Tiny pixel decorations. Purely ornamental: every one is aria-hidden and
 * inherits currentColor, so a parent's text color tints it.
 */

const DIAMOND = ["..#..", ".###.", "#####", ".###.", "..#.."];

function Grid({ rows, size, className = "", style }: { rows: string[]; size: number; className?: string; style?: CSSProperties }) {
  const w = rows[0].length;
  const h = rows.length;
  return (
    <svg
      aria-hidden
      width={size}
      height={(size * h) / w}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      className={`inline-block shrink-0 ${className}`}
      style={style}
    >
      {rows.flatMap((r, y) => [...r].map((c, x) => (c === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" /> : null)))}
    </svg>
  );
}

/** Four-point pixel sparkle. `twinkle` animates it (respects reduced motion). */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- same signature as before, so callers need no change
export function Sparkle(_props: { size?: number; twinkle?: boolean; className?: string; delay?: number }) {
  // Retired in Living Pixels: no ornamental sparkles in the interface. Kept so callers need no change.
  return null;
}

export function Gem({ size = 8, className = "" }: { size?: number; className?: string }) {
  return <Grid rows={DIAMOND} size={size} className={className} />;
}

/** A short dotted pixel rule with a gem in the middle; used under headings. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- same signature as before, so callers need no change
export function PixelDivider(_props: { className?: string }) {
  return null; // Retired: headings are separated by space, not ornaments.
}

/** Sparkles tucked into a framed surface's corners. Parent must be `relative`. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- same signature as before, so callers need no change
export function CornerSparkles(_props: { tone?: string }) {
  return null; // Retired with the sparkles.
}
