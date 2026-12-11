"use client";

import { PixelIcon, type IconName } from "@/components/ui/PixelIcon";
import { useI18n, type MessageKey } from "@/i18n";
import { useHydrated } from "@/lib/persistentStore";
import { useSyncStatus, type SyncPhase } from "@/lib/sync/client";
import { openCloudSaves } from "./cloudSavesStore";

const LOOK: Record<SyncPhase, { icon: IconName; label: MessageKey; className: string }> = {
  unconfigured: { icon: "cloud", label: "sync.badge.unconfigured", className: "text-ink-mute" },
  "signed-out": { icon: "cloud", label: "sync.badge.signedOut", className: "text-ink-mute" },
  saving: { icon: "upload", label: "sync.badge.saving", className: "text-ink-soft" },
  synced: { icon: "check", label: "sync.badge.synced", className: "text-label" },
  offline: { icon: "offline", label: "sync.badge.offline", className: "text-[var(--lp-ember)]" },
  error: { icon: "close", label: "sync.badge.error", className: "text-[var(--lp-danger)]" },
  conflict: { icon: "layers", label: "sync.badge.conflict", className: "text-[var(--lp-danger)]" },
};

/** Cloud save state (Saving / Synced / Offline / Sync failed…). Opens Cloud saves. */
export function SyncBadge({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const { t } = useI18n();
  const hydrated = useHydrated();
  const s = useSyncStatus();
  if (!hydrated) return null;
  const look = LOOK[s.phase];
  const label = t(look.label);
  return (
    <button
      type="button"
      onClick={() => openCloudSaves()}
      data-sync-phase={s.phase}
      aria-label={`${t("sync.open")}: ${label}`}
      title={t("sync.open")}
      className={`px-focus flex min-h-11 items-center gap-1.5 rounded-[var(--r-2)] px-2 text-xs leading-none transition-colors duration-150 hover:bg-[var(--lp-surface)] ${look.className} ${className}`}
    >
      <PixelIcon name={look.icon} size={10} className={s.phase === "saving" ? "animate-pulse" : ""} />
      <span className={compact ? "sr-only min-[420px]:not-sr-only" : ""} aria-live="polite">
        {label}
      </span>
    </button>
  );
}
