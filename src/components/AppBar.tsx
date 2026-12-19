"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";
import { LanguageSwitch } from "./LanguageSwitch";
import { PixelButton } from "./ui/PixelButton";
import { PixelIcon } from "./ui/PixelIcon";
import { SettingsModal } from "./SettingsModal";
import { SyncBadge } from "./sync/SyncBadge";
import { useI18n, type MessageKey } from "@/i18n";
import { useOnline } from "@/lib/useOnline";
import { useSave } from "@/lib/gameStore";
import { useHydrated } from "@/lib/persistentStore";

const STEPS: { href: string; label: MessageKey }[] = [
  { href: "/worlds", label: "nav.world" },
  { href: "/studio", label: "nav.cast" },
  { href: "/builder", label: "nav.setting" },
  { href: "/play", label: "nav.play" },
];

export function AppBar() {
  const { t } = useI18n();
  const pathname = usePathname();
  const online = useOnline();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const current = STEPS.findIndex((s) => pathname.startsWith(s.href));
  // A step is ticked only when it is really done: a world chosen, someone in the cast,
  // and the setting counted once both are done and the player has moved past it.
  const save = useSave();
  const hydrated = useHydrated();
  const finished = [!!save.worldId, !!save.worldId && save.characters.length > 0, !!save.worldId && save.characters.length > 0 && current > 2, false];

  return (
    <header className="sticky top-0 z-40 border-b-2 border-line bg-surface/95 shadow-[0_4px_14px_rgba(91,74,134,0.08)] backdrop-blur-sm" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
      <div className="content-grid flex items-center justify-between gap-1.5 py-2 min-[360px]:gap-3">
        <Link href="/" className="px-focus flex min-h-11 shrink-0 items-center" aria-label={t("nav.home")}>
          <Logo size="sm" />
        </Link>
        <div className="flex items-center gap-1 min-[360px]:gap-2">
          {!online && (
            <span className="flex items-center gap-1 bg-coral px-1.5 py-1 font-label text-[10px] uppercase text-ink" role="status">
              <PixelIcon name="offline" size={10} />
              {t("nav.offline")}
            </span>
          )}
          {/* Offline already says it all; otherwise the cloud save state (Saving / Synced / Sync failed…). */}
          {online && <SyncBadge compact />}
          <LanguageSwitch />
          <PixelButton size="sm" variant="ghost" icon="gear" onClick={() => setSettingsOpen(true)} aria-label={t("common.settings")} className="min-w-11" />
        </div>
      </div>
      {current >= 0 && (
        <nav className="editorial-steps" aria-label={t("nav.steps")}>
          {STEPS.map((step,i)=><Link key={step.href} href={step.href} aria-label={t(step.label)} title={t(step.label)} aria-current={i===current?"step":undefined} data-done={hydrated&&finished[i]}><span/></Link>)}
        </nav>
      )}
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </header>
  );
}
