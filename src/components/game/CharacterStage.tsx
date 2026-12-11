"use client";

import type { ReactNode } from "react";
import { LivingScene } from "@/components/art/LivingScene";
import { TextReveal } from "@/components/motion/TextReveal";
import { artFor } from "@/lib/character/art";
import { useI18n } from "@/i18n";
import type { Character } from "@/lib/types";

/**
 * Character Studio's stage: the selected character standing in the living
 * dusk scene (the same illustration as the title screen), with their name in
 * the story serif. Choosing another character swaps the actor (they hop once
 * as they arrive) and re-reveals the name. The illustration is the focus;
 * the form below is the workbench.
 */
export function CharacterStage({ character, children }: { character: Character; children?: ReactNode }) {
  const { t } = useI18n();
  const name = character.name.trim() || t("common.unnamed");
  const meta = [character.age.trim() ? t("common.ageValue", { age: character.age.trim() }) : null, character.identity.trim() || null].filter(Boolean).join(" · ");
  return (
    <section className="relative mb-10 overflow-hidden rounded-[var(--r-3)] border border-line" aria-label={name} data-character-stage>
      <div className="relative h-[220px] sm:h-[260px]">
        <LivingScene variant="strip" actors={[artFor(character).sprite.src]} />
        <div className="pointer-events-none absolute inset-x-0 top-0 p-5 sm:p-6">
          <TextReveal key={character.id + name} as="h2" text={name} className="lp-story block text-[2rem] leading-none text-ink sm:text-[2.5rem]" />
          {meta && <p className="mt-2 max-w-md text-sm text-ink-soft">{meta}</p>}
        </div>
      </div>
      {children && <div className="border-t border-line bg-surface">{children}</div>}
    </section>
  );
}
