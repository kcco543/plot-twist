"use client";

import { useRouter } from "next/navigation";
import { ActionBar, ScreenHeader } from "@/components/ScreenHeader";
import { WorldCard } from "@/components/game/WorldCard";
import { PixelButton, PixelLink } from "@/components/ui/PixelButton";
import { gameActions, useSave } from "@/lib/gameStore";
import { WORLDS, getWorld } from "@/lib/worlds";
import { useI18n } from "@/i18n";
import { useWorldIndex } from "@/lib/saves/worldSaves";

export default function WorldSelectPage() {
  const { t, tx } = useI18n();
  const router = useRouter();
  const save = useSave();
  const selected = getWorld(save.worldId);
  const index = useWorldIndex();
  const savesOf = (id: string) => index.worlds.filter((w) => w.theme === id).length;

  return (
    <>
      <main className="content-grid flex-1 pt-8 sm:pt-10">
        <ScreenHeader kicker={t("worlds.kicker")} title={t("worlds.heading")}>
          {t("worlds.intro")}
        </ScreenHeader>
        <div role="radiogroup" aria-label={t("worlds.group")} className="lp-stagger grid grid-cols-1 gap-x-6 gap-y-12 min-[560px]:grid-cols-2 xl:grid-cols-4">
          {WORLDS.map((w) => (
            <WorldCard key={w.id} world={w} selected={save.worldId === w.id} saves={savesOf(w.id)} onSelect={() => gameActions.selectWorld(w.id)} />
          ))}
        </div>
      </main>
      <ActionBar>
        <PixelLink href="/" variant="ghost" icon="left">
          {t("common.title")}
        </PixelLink>
        <p className="order-first w-full text-center text-sm text-ink-mute sm:order-none sm:w-auto" aria-live="polite">
          {selected ? (
            <>
              {t("worlds.selectedLabel")} <span className="lp-story text-base italic text-ink">{tx(`worlds.list.${selected.id}.name`)}</span>
            </>
          ) : (
            t("worlds.none")
          )}
        </p>
        <PixelButton variant="primary" iconRight="right" disabled={!selected} onClick={() => router.push("/studio")}>
          {t("common.continue")}
        </PixelButton>
      </ActionBar>
    </>
  );
}
