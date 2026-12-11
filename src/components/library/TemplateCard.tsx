"use client";

import type { ReactNode } from "react";
import { ArtImage } from "@/components/ui/ArtImage";
import { artFor } from "@/lib/character/art";
import type { Character } from "@/lib/types";
import { useI18n } from "@/i18n";

/** Portrait + name + the basics, for picking a library character. */
export function TemplatePreview({ character, children, compact = false }: { character: Character; children?: ReactNode; compact?: boolean }) {
  const { t } = useI18n();
  const name = character.name.trim() || t("library.unnamedOriginal");
  const sub = [character.age.trim() && t("common.ageValue", { age: character.age.trim() }), character.identity.trim()].filter(Boolean).join(" · ");
  const about = character.personality.trim() || character.background.trim();
  return (
    <div className="flex min-w-0 gap-3">
      <div className="shrink-0 self-start overflow-hidden rounded-[var(--r-2)] bg-well">
        <ArtImage art={artFor(character).portrait} alt="" showTag={false} className={compact ? "w-12" : "w-20 sm:w-24"} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-[15px] font-medium leading-tight text-ink [overflow-wrap:anywhere]">{name}</p>
        {sub && <p className="text-xs text-ink-mute [overflow-wrap:anywhere]">{sub}</p>}
        {about && !compact && <p className="line-clamp-2 text-sm leading-snug text-ink-soft [overflow-wrap:anywhere]">{about}</p>}
        {children}
      </div>
    </div>
  );
}
