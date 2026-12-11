"use client";

import Link from "next/link";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { peekWorld, useActiveWorld } from "@/lib/saves/worldSaves";
import { canWrite } from "@/lib/saves/schema";
import { useSave } from "@/lib/gameStore";
import { getWorld } from "@/lib/worlds";
import { useI18n } from "@/i18n";
import { useWorldName } from "./worldNames";

/** Slim bar under the top bar on game screens: which world save you are in, and a way back to My Worlds. */
export function CurrentWorldStrip() {
  const { t } = useI18n();
  const world = useActiveWorld();
  const nameOf = useWorldName();
  useSave(); // re-check when the world's data changes (e.g. another tab or a sync)
  if (!world) return null;
  // Saved by a newer build that older builds must not edit: say so (writes are refused in gameStore).
  const locked = !canWrite(peekWorld(world.id));
  const theme = getWorld(world.theme);
  return (
    <div className="border-b border-line" data-world-strip>
      <div className="content-grid flex items-center justify-between gap-3 py-1.5">
        <p className="flex min-w-0 items-center gap-2 text-sm">
          <span className="shrink-0 text-xs text-ink-mute">{t("myWorlds.inWorld")}</span>
          <span className="flex shrink-0 text-ink-mute">
            <PixelIcon name={theme?.icon ?? "globe"} size={11} />
          </span>
          <span className="lp-story truncate text-[15px] italic text-ink" data-world-name>
            {nameOf(world)}
          </span>
        </p>
        <span className="flex shrink-0 items-center gap-1">
          <Link href="/library" className="px-focus flex min-h-9 items-center gap-1 px-1 text-xs text-ink-mute transition-colors hover:text-ink">
            <PixelIcon name="book" size={10} />
            <span className="hidden sm:inline">{t("library.menu")}</span>
            <span className="sr-only sm:hidden">{t("library.menu")}</span>
          </Link>
          <Link href="/#my-worlds" className="px-focus flex min-h-9 items-center gap-1 px-1 text-xs text-ink-mute transition-colors hover:text-ink">
            <PixelIcon name="globe" size={10} />
            {t("myWorlds.switch")}
          </Link>
        </span>
      </div>
      {locked && (
        <p role="status" className="content-grid py-1 text-sm text-[var(--lp-ember)]" data-world-read-only>
          {t("myWorlds.readOnly")}
        </p>
      )}
    </div>
  );
}
