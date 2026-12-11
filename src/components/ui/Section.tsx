import type { ReactNode } from "react";
import { PixelIcon } from "./PixelIcon";

/**
 * Disclosure section (DESIGN-SYSTEM.md §5, progressive disclosure).
 * A hairline, a heading and a chevron; the content opens in 220 ms
 * (living-pixels.css: details[open]). No frame: one level of containers only.
 * `meta` sits at the right of the heading (e.g. "2 of 4 written").
 */
export function Section({ title, meta, defaultOpen = false, children, className = "" }: { title: ReactNode; meta?: ReactNode; defaultOpen?: boolean; children: ReactNode; className?: string }) {
  return (
    <details open={defaultOpen} className={`lp-section border-t border-line ${className}`}>
      <summary className="px-focus flex min-h-14 list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
        <PixelIcon name="right" size={10} className="lp-chevron shrink-0 text-ink-mute" />
        <h3 className="lp-h2">{title}</h3>
        {meta && <span className="ml-auto text-xs text-ink-mute">{meta}</span>}
      </summary>
      <div className="pb-8 pt-2">{children}</div>
    </details>
  );
}
