"use client";

import type { ReactNode } from "react";
import { LivingScene } from "@/components/art/LivingScene";
import { TextReveal } from "@/components/motion/TextReveal";
import { artFor } from "@/lib/character/art";
import { ArtImage } from "@/components/ui/ArtImage";
import { useI18n } from "@/i18n";
import type { Character } from "@/lib/types";

/**
 * Character Studio's stage: the selected character standing in the living
 * scene (the same illustration as the title screen), their portrait as a
 * framed cut-out overlapping the scene's lower edge, and their name in the
 * display serif. Choosing another character swaps the actor (they hop once
 * as they arrive) and re-reveals the name. The illustration is the focus;
 * the form below is the workbench.
 */
export function CharacterStage({ character, children }: { character: Character; children?: ReactNode }) {
  const { t } = useI18n();
  const name = character.name.trim() || t("common.unnamed");
  const meta = [character.age.trim() ? t("common.ageValue", { age: character.age.trim() }) : null, character.identity.trim() || null].filter(Boolean).join(" · ");
  const art = artFor(character);
  return (
    <section className="relative mb-10" aria-label={name} data-character-stage>
      <div className="relative h-[220px] overflow-hidden rounded-[10px] shadow-[0_0_0_2px_var(--ba-ink)] sm:h-[270px]">
        <LivingScene variant="strip" actors={[art.sprite.src]} />
        <div className="pointer-events-none absolute inset-x-0 top-0 p-5 pl-[8.5rem] sm:p-6 sm:pl-[11rem]">
          <TextReveal key={character.id + name} as="h2" text={name} className="ba-display block text-[2.25rem] text-ink sm:text-[3rem]" />
          {meta && <p className="mt-2 inline-block max-w-md rounded-[4px] bg-[rgb(255_246_228/0.9)] px-2 py-0.5 text-sm font-medium text-ink-soft">{meta}</p>}
        </div>
      </div>
      {/* Portrait: a cut-out that overlaps the picture's edge (layered, not boxed in). */}
      <div className="absolute left-4 top-4 w-[6.5rem] overflow-hidden rounded-[10px] bg-[var(--ba-cream)] shadow-[0_0_0_3px_var(--ba-ink),0_6px_0_3px_var(--ba-sun)] sm:left-6 sm:top-6 sm:w-[8.5rem]" data-stage-portrait>
        <ArtImage key={character.id} art={art.portrait} alt="" showTag={false} className="aspect-square w-full" />
      </div>
      {children && <div className="mt-6 rounded-[10px] border border-line bg-surface">{children}</div>}
    </section>
  );
}
