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
    <header className="sticky top-0 z-40 border-b border-line" style={{ paddingTop: "env(safe-area-inset-top, 0px)", background: "var(--lp-canvas)" }}>
      <div className="content-grid flex items-center justify-between gap-1.5 py-2 min-[360px]:gap-3">
        <Link href="/" className="px-focus flex min-h-11 shrink-0 items-center" aria-label={t("nav.home")}>
          <Logo size="sm" />
        </Link>
        <nav aria-label={t("nav.steps")} className="hidden lg:block">
          <ol className="flex items-center gap-6">
            {STEPS.map((s, i) => {
              const active = i === current;
              const done = hydrated && i !== current && finished[i];
              return (
                <li key={s.href} className="flex items-center gap-1">
                  <Link
                    href={s.href}
                    aria-current={active ? "step" : undefined}
                    className={`px-focus flex min-h-11 items-center gap-2 text-sm transition-colors duration-150 ${
                      active ? "text-ink shadow-[inset_0_-2px_0_var(--lp-sage)]" : "text-ink-mute hover:text-ink"
                    }`}
                  >
                    <span className={`text-xs tabular-nums ${active ? "text-label" : done ? "text-label" : "text-ink-mute"}`}>
                      {done ? <PixelIcon name="check" size={10} /> : String(i + 1).padStart(2, "0")}
                    </span>
                    {t(s.label)}
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>
        <div className="flex items-center gap-1 min-[360px]:gap-2">
          {!online && (
            <span className="flex items-center gap-1.5 px-1.5 text-xs text-[var(--lp-danger)]" role="status">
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
        <div className="lg:hidden" data-step-row>
          <div className="content-grid flex items-center gap-3 pb-2.5">
            <span className="text-xs text-ink-mute">{t("nav.stepOf", { n: current + 1, total: STEPS.length })}</span>
            <span className="text-sm font-medium text-ink">{t(STEPS[current].label)}</span>
            <span className="ml-auto flex gap-1" aria-hidden>
              {STEPS.map((s, i) => (
                <span key={s.href} className={`block h-0.5 w-6 transition-colors duration-300 ${i <= current ? "bg-[var(--lp-sage)]" : "bg-line"}`} />
              ))}
            </span>
          </div>
        </div>
      )}
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </header>
  );
}
