import type { ReactNode } from "react";
import { TextReveal } from "./motion/TextReveal";

/**
 * Page title block shared by every in-game screen: a small eyebrow, the
 * title (revealed word by word), and an optional lede. No pills, rules or
 * shadows: type, scale and space do the work (DESIGN-SYSTEM.md §3).
 */
export function ScreenHeader({ kicker, title, children }: { kicker: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-10 sm:mb-12">
      <p className="lp-eyebrow">{kicker}</p>
      <TextReveal as="h1" text={title} className="lp-title mt-3" />
      {children && <div className="lp-lede mt-4">{children}</div>}
    </header>
  );
}

/** Bottom BACK / CONTINUE bar. Sticky, a hairline on top, clears the home indicator; steps aside when the phone keyboard is open. */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div
      className="action-bar sticky bottom-0 z-30 mt-16 border-t border-line"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)", background: "var(--lp-canvas)" }}
    >
      <div className="content-grid flex flex-wrap items-center justify-between gap-3 py-3">{children}</div>
    </div>
  );
}
