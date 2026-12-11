import type { ReactNode } from "react";
import { LivingScene } from "@/components/art/LivingScene";

/**
 * Empty state (DESIGN-SYSTEM.md §5): the same dusk bank as the title screen,
 * waiting for someone to arrive, with a story-serif title, one sentence and
 * the next step. Every empty collection uses this, so "nothing here yet"
 * still looks like the same world.
 */
export function EmptyState({ title, body, children, cast = 0 }: { title: string; body?: ReactNode; children?: ReactNode; cast?: number }) {
  return (
    <div className="overflow-hidden rounded-[var(--r-3)] border border-line" data-empty-state>
      <div className="relative h-[160px] sm:h-[180px]">
        <LivingScene variant="strip" cast={cast} />
      </div>
      <div className="flex flex-col items-start gap-3 border-t border-line p-6">
        <h2 className="lp-story text-2xl text-ink">{title}</h2>
        {body && <p className="max-w-lg text-ink-soft">{body}</p>}
        {children && <div className="mt-2 flex flex-wrap gap-3">{children}</div>}
      </div>
    </div>
  );
}
