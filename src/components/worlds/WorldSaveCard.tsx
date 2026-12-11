"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArtImage } from "@/components/ui/ArtImage";
import { PixelButton } from "@/components/ui/PixelButton";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { worldArt } from "@/assets/manifest";
import { artFor } from "@/lib/character/art";
import { WORLD_NAME_MAX } from "@/lib/saves/format";
import type { WorldSave } from "@/lib/saves/worldSaves";
import type { Character } from "@/lib/types";
import { getWorld } from "@/lib/worlds";
import { useI18n } from "@/i18n";
import { worldToneStyle } from "@/lib/theme/worldTone";

/** Where this world is saved, shown while signed in to cloud saves. */
export type CardSync = "cloud" | "device" | "conflict" | null;

type Props = {
  world: WorldSave;
  name: string;
  current: boolean;
  /** Up to 6 characters, for the little sprite row. */
  cast: Pick<Character, "id" | "name" | "portrait" | "art">[];
  thumbnail: string | null;
  busy: "copying" | "deleting" | null;
  onContinue: () => void;
  onRename: (name: string) => boolean;
  onDuplicate: () => void;
  onDelete: () => void;
  sync?: CardSync;
  onExport?: () => void;
  onResolve?: () => void;
  /** "feature": the most recent world, large and full-width. "tile": the supporting grid. */
  layout?: "feature" | "tile";
};

/** One world save on the My Worlds shelf. */
export function WorldSaveCard({ world, name, current, cast, thumbnail, busy, onContinue, onRename, onDuplicate, onDelete, sync = null, onExport, onResolve, layout = "tile" }: Props) {
  const { t, tx, locale } = useI18n();
  const theme = getWorld(world.theme);
  const themeName = theme ? tx(`worlds.list.${theme.id}.name`) : t("myWorlds.noTheme");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);

  const startRename = () => {
    setDraft(name);
    setEditing(true);
  };
  const stopRename = () => {
    setEditing(false);
    requestAnimationFrame(() => document.getElementById(`rename-btn-${world.id}`)?.focus());
  };
  const save = () => {
    if (onRename(draft)) stopRename();
  };

  const count = world.characterCount;
  const played = new Date(world.lastPlayedAt).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
  const feature = layout === "feature";
  const castLabel = count === 0 ? t("myWorlds.noCharacters") : count === 1 ? t("myWorlds.character") : t("myWorlds.characters", { count });
  const more = useRef<HTMLDetailsElement>(null);
  const pick = (fn: () => void) => () => {
    if (more.current) more.current.open = false;
    fn();
  };

  const art = (
    <div className={`lp-world-art relative overflow-hidden rounded-[10px] bg-well ${feature ? "aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[22rem]" : "aspect-[16/10]"}`}>
      {thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element -- generated pixel map, must not be resampled
        <img src={thumbnail} alt={t("myWorlds.previewAlt", { name })} className="pixelated absolute inset-0 h-full w-full object-cover" draggable={false} />
      ) : theme ? (
        <ArtImage art={worldArt[theme.id]} alt={t("myWorlds.previewAlt", { name })} fit="cover" showTag={false} className="absolute inset-0 h-full w-full" />
      ) : (
        <div className="px-checker absolute inset-0 grid place-items-center">
          <PixelIcon name="globe" size={32} className="text-ink-mute" />
        </div>
      )}
      {current && (
        <span className="absolute right-2 top-2 flex items-center gap-1 rounded-[4px] bg-[var(--ba-sun)] px-2 py-1 text-xs font-semibold leading-none text-[var(--ba-ink)] shadow-[0_0_0_2px_var(--ba-ink)]">
          <PixelIcon name="play" size={9} /> {t("myWorlds.current")}
        </span>
      )}
      {cast.length > 0 && (
        // The cast stands on the picture's bottom edge, a little over it.
        <span className={`absolute bottom-0 left-3 flex ${feature ? "gap-1" : "gap-0.5"}`} aria-hidden>
          {cast.map((c) => (
            <ArtImage key={c.id} art={artFor(c).sprite} alt="" showTag={false} className={feature ? "w-10 sm:w-14" : "w-7 sm:w-8"} />
          ))}
        </span>
      )}
    </div>
  );

  const title = editing ? (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <label className="text-xs font-medium text-ink-soft" htmlFor={`rename-${world.id}`}>
        {t("myWorlds.nameLabel")}
      </label>
      <input
        ref={input}
        id={`rename-${world.id}`}
        className="px-input"
        value={draft}
        maxLength={WORLD_NAME_MAX}
        placeholder={t("myWorlds.namePlaceholder")}
        enterKeyHint="done"
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            stopRename();
          }
        }}
      />
      <div className="flex gap-2">
        <PixelButton type="submit" size="sm" variant="success" icon="check" disabled={!draft.trim()} className="flex-1">
          {t("myWorlds.save")}
        </PixelButton>
        <PixelButton type="button" size="sm" variant="ghost" icon="close" onClick={stopRename} aria-label={t("myWorlds.cancelRename")} className="min-w-11" />
      </div>
    </form>
  ) : feature ? (
    <h3 className="ba-display text-[2.25rem] text-[var(--world-deep)] [overflow-wrap:anywhere] sm:text-[3rem]">{name}</h3>
  ) : (
    <h3 className="lp-story text-[1.5rem] font-semibold leading-tight text-ink [overflow-wrap:anywhere]">{name}</h3>
  );

  // One line instead of a table: theme · cast (· last played on tiles).
  const meta = (
    <p className="text-sm leading-snug text-ink-soft">
      <span className={theme ? "" : "text-ink-mute"}>{themeName}</span>
      <span aria-hidden> · </span>
      <span className={count ? "" : "text-ink-mute"}>{castLabel}</span>
      {!feature && (
        <>
          <span aria-hidden> · </span>
          <span className="tabular-nums" title={t("myWorlds.lastPlayed")}>{new Date(world.lastPlayedAt).toLocaleDateString(locale, { month: "short", day: "numeric" })}</span>
        </>
      )}
    </p>
  );

  const syncLine = sync && (
    <p
      data-testid="card-sync"
      data-sync={sync}
      className={`flex items-center gap-1.5 text-xs ${sync === "conflict" ? "text-coral-deep" : sync === "cloud" ? "text-mint-deep" : "text-ink-soft"}`}
    >
      <PixelIcon name={sync === "conflict" ? "layers" : sync === "cloud" ? "cloud" : "phone"} size={10} />
      {sync === "conflict" ? t("sync.cardConflict") : sync === "cloud" ? t("sync.cardCloud") : t("sync.cardDevice")}
      {sync === "conflict" && onResolve && (
        <button type="button" className="px-focus ml-auto underline underline-offset-2" onClick={onResolve}>
          {t("sync.cardResolve")}
        </button>
      )}
    </p>
  );

  // Secondary actions live in one small menu (tap or keyboard; never hover-only).
  const actions = (
    <details ref={more} className="relative">
      <summary
        id={`rename-btn-${world.id}`}
        aria-label={t("myWorlds.actions", { name })}
        className="px-focus flex min-h-11 list-none items-center gap-1.5 rounded-[8px] px-3 text-sm font-medium text-ink-soft hover:bg-[rgb(39_60_61/0.07)] [&::-webkit-details-marker]:hidden"
      >
        <span aria-hidden className="tracking-[0.15em]">•••</span> {t("myWorlds.more")}
      </summary>
      <div role="group" aria-label={t("myWorlds.actions", { name })} className="animate-pop absolute bottom-full left-0 z-20 mb-2 flex min-w-[12rem] flex-col rounded-[10px] border-2 border-[var(--ba-ink)] bg-[var(--ba-cream)] p-1.5 shadow-[0_4px_0_rgb(39_60_61/0.2)]">
        <PixelButton size="sm" variant="ghost" icon="pencil" onClick={pick(startRename)} disabled={editing || busy !== null} className="justify-start">
          {t("myWorlds.rename")}
        </PixelButton>
        <PixelButton size="sm" variant="ghost" icon="plus" onClick={pick(onDuplicate)} loading={busy === "copying"} disabled={busy !== null} className="justify-start">
          {busy === "copying" ? t("myWorlds.copying") : t("myWorlds.duplicate")}
        </PixelButton>
        {onExport && (
          <PixelButton size="sm" variant="ghost" icon="down" onClick={pick(onExport)} disabled={busy !== null} className="justify-start">
            {t("sync.exportWorld")}
          </PixelButton>
        )}
        <PixelButton size="sm" variant="ghost" icon="trash" onClick={pick(onDelete)} disabled={busy !== null} className="justify-start !text-[var(--ba-rust)]">
          {t("myWorlds.delete")}
        </PixelButton>
      </div>
    </details>
  );

  if (feature)
    return (
      <article aria-label={name} data-world-feature className={`lp-save relative ${current ? "is-current" : ""}`} style={worldToneStyle(theme?.id)}>
        {/* A band in the world's own colour bleeds to the page edges behind the feature. */}
        <div aria-hidden className="absolute inset-y-[-2.5rem] left-1/2 -z-10 w-screen -translate-x-1/2 bg-[var(--world-field)]">
          <div className="ba-edge ba-edge--hills" style={{ "--edge": "var(--world-field)" } as CSSProperties} />
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12">
          <div className="shadow-[0_6px_0_var(--world-accent)] rounded-[10px]">{art}</div>
          <div className="flex flex-col justify-center gap-4">
            <p className="lp-eyebrow !text-[var(--world-deep)]">{t("myWorlds.latest", { when: played })}</p>
            {title}
            {meta}
            {syncLine}
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <PixelButton variant="primary" size="lg" icon="play" onClick={onContinue} disabled={busy !== null}>
                {t("myWorlds.continue")}
              </PixelButton>
              {actions}
            </div>
          </div>
        </div>
      </article>
    );

  return (
    <article aria-label={name} className={`lp-save relative flex w-full flex-col ${current ? "is-current" : ""}`} style={worldToneStyle(theme?.id)}>
      <div className="rounded-[10px] shadow-[0_4px_0_var(--world-accent)]">{art}</div>
      <div className="flex flex-1 flex-col gap-1.5 pt-5">
        {title}
        {meta}
        {syncLine}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
          <PixelButton variant="secondary" size="sm" icon="play" onClick={onContinue} disabled={busy !== null}>
            {t("myWorlds.continue")}
          </PixelButton>
          {actions}
        </div>
      </div>
    </article>
  );
}
