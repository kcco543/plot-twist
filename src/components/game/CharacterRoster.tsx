"use client";

import { ArtImage } from "@/components/ui/ArtImage";
import { PixelButton } from "@/components/ui/PixelButton";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { artFor } from "@/lib/character/art";
import { useI18n } from "@/i18n";
import type { Character } from "@/lib/types";

export function CharacterRoster({
  characters,
  selectedId,
  onSelect,
  onAdd,
  onImport,
}: {
  characters: Character[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
  /** "Add from Library". */
  onImport?: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-3">
      {/* Phones: horizontal swipe strip. Desktop: vertical list. */}
      <ul className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0" aria-label={t("studio.castList")}>
        {characters.map((c) => {
          const active = c.id === selectedId;
          return (
            <li key={c.id} className="shrink-0 snap-start lg:shrink">
              <button
                onClick={() => onSelect(c.id)}
                aria-current={active ? "true" : undefined}
                className={`lp-roster-item px-focus flex w-44 items-center gap-3 rounded-[var(--r-2)] py-1.5 pl-2 pr-3 text-left transition-colors duration-150 lg:w-full ${active ? "bg-[var(--lp-raised)]" : "hover:bg-[var(--lp-surface)]"}`}
              >
                <ArtImage art={artFor(c).sprite} alt="" showTag={false} className={`w-10 shrink-0 ${active ? "lp-breathe" : "opacity-80"}`} />
                <span className="min-w-0">
                  <span className={`flex items-center gap-1 text-[15px] font-medium ${active ? "text-ink" : "text-ink-soft"}`}>
                    <span className="truncate">{c.name.trim() || t("common.unnamed")}</span>
                    {c.templateId && (
                      <span className="shrink-0 text-label" title={t("library.fromLibrary")}>
                        <PixelIcon name="book" size={9} />
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-xs text-ink-mute">{c.age.trim() ? t("common.ageValue", { age: c.age.trim() }) : t("common.ageUnknown")}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
        <PixelButton variant="secondary" size="sm" icon="plus" onClick={onAdd} className="w-full">
          {onImport ? t("library.createNew") : t("studio.new")}
        </PixelButton>
        {onImport && (
          <PixelButton variant="ghost" size="sm" icon="book" onClick={onImport} className="w-full">
            {t("library.addFromLibrary")}
          </PixelButton>
        )}
      </div>
    </div>
  );
}
