"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { getCharacterArt } from "@/assets/manifest";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { LoadingDots } from "@/components/ui/LoadingDots";
import { splitTrailingSpace } from "@/lib/dialogue/typewriter";
import type { Typewriter } from "@/lib/useTypewriter";
import type { Action } from "@/lib/story/engine";
import type { Character } from "@/lib/types";
import { useI18n } from "@/i18n";

/**
 * PLAY DOCK — the one place story text and controls live under the stage.
 * --------------------------------------------------------------------------
 *   ┌──────────────────────────────────────────────────────────┐
 *   │ [portrait]  Name                                    2/4  │  dialogue: the current line only
 *   │             The line, typed out…  ▼                      │  (earlier lines are in the Journal)
 *   ├──────────────────────────────────────────────────────────┤
 *   │ tip / conversation choices (only when there are some)    │  `talk`
 *   └──────────────────────────────────────────────────────────┘
 *     ○ ○ ○  Wren · irritated  Talk to…      Observe Wait Twist!  [ Talk ]
 *     cast (tap to select; ⓘ opens character info)   secondary      primary
 *
 * The stage no longer repeats the line in a speech bubble: this is the
 * focused dialogue. Ambient conversations between characters still show
 * as short bubbles on the stage.
 */
const SECONDARY: { id: Action; icon: "eye" | "clock" | "star" }[] = [
  { id: "observe", icon: "eye" },
  { id: "wait", icon: "clock" },
  { id: "twist", icon: "star" },
];

export function PlayDock({
  speaker,
  speakerChar,
  text,
  typer,
  onAdvance,
  lineId,
  index,
  total,
  busy,
  note,
  extra,
  talk,
  talking,
  actionsDisabled,
  targetName,
  onAction,
  cast,
  selectedId,
  onSelect,
  elsewhere,
  mood,
  onInfo,
  onTalkTo,
  castDisabled,
  phone,
  activity,
}: {
  speaker: string;
  /** The speaking character (portrait), or null for the narrator. */
  speakerChar: Character | null;
  text: string;
  typer: Typewriter;
  onAdvance: () => void;
  lineId: string;
  index: number;
  total: number;
  busy: boolean;
  note?: string | null;
  /** Cards that belong with the current line (photo / gift moments). */
  extra?: ReactNode;
  /** First-time tip, the "who should they talk to" picker, or the conversation panel. */
  talk?: ReactNode;
  /** A conversation is open: its panel replaces the story actions. */
  talking: boolean;
  actionsDisabled: boolean;
  targetName: string | null;
  onAction: (a: Action) => void;
  cast: Character[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  elsewhere: (id: string) => string | null;
  mood: string | null;
  onInfo: () => void;
  /** Start a conversation with the selected character (null: not possible now). */
  onTalkTo: (() => void) | null;
  castDisabled: boolean;
  phone: boolean;
  /** What someone is doing right now ("heading to the lantern"), read when the chip is pointed at. */
  activity?: (id: string) => string;
}) {
  const { t } = useI18n();
  const { shown, rest, done } = typer;
  const [head, space] = splitTrailingSpace(shown);
  const more = index < total - 1;
  const disabled = !targetName || busy || actionsDisabled;
  const scroller = useRef<HTMLDivElement>(null);
  const caret = useRef<HTMLSpanElement>(null);
  const hintFor = (a: Action) => t(`playActionHints.${a}` as "playActionHints.talk", { name: targetName ?? "" });
  const unnamed = t("common.unnamed");
  const selected = cast.find((c) => c.id === selectedId) ?? null;
  const portrait = (c: Character) => c.art?.portrait ?? getCharacterArt(c.portrait).portrait.src;

  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [lineId]);
  useLayoutEffect(() => {
    const sc = scroller.current;
    const c = caret.current;
    if (!sc || !c || done) return;
    const bottom = c.offsetTop + c.offsetHeight + 6;
    if (bottom > sc.scrollTop + sc.clientHeight) sc.scrollTop = bottom - sc.clientHeight;
  }, [shown, done]);

  return (
    <section aria-label={t("play.dialogue")} data-dialogue-dock className="flex h-full min-h-0 flex-col gap-2">
      {/* Dialogue: portrait, name, the current line. Click / tap / Space to continue. As tall as the line
          needs (never stretched into an empty box); a long line scrolls inside. */}
      <div className="flex min-h-0 shrink flex-col overflow-hidden rounded-[4px] bg-[var(--color-surface)]">
        <div ref={scroller} data-dialogue-scroll className="min-h-[4.5rem] shrink-[4] overflow-y-auto overscroll-contain [scrollbar-width:thin]">
          <button type="button" onClick={onAdvance} className="px-focus flex w-full cursor-pointer items-start gap-4 px-4 py-3 text-left sm:px-5 sm:py-4" aria-label={done && more ? t("play.nextLine") : t("play.showFullLine")}>
            {speakerChar ? (
              // eslint-disable-next-line @next/next/no-img-element -- pixel portrait, drawn at a whole multiple of 32 px
              <img src={portrait(speakerChar)} alt="" width={48} height={48} draggable={false} className="pixelated size-12 shrink-0 rounded-[2px] bg-[var(--color-well)] object-cover" data-dialogue-portrait />
            ) : null}
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-3">
                <span className="cine-pixel truncate text-[15px] font-semibold text-[var(--color-label)]" data-dialogue-speaker>
                  {speaker}
                </span>
                {total > 1 && <span className="shrink-0 text-xs text-[var(--color-ink-mute)] tabular-nums">{t("play.lineCount", { n: index + 1, total })}</span>}
              </span>
              {!busy && (
                <span className="sr-only" aria-live="polite">
                  {speaker}: {text}
                </span>
              )}
              <span className="cine-pixel mt-1 block whitespace-pre-line break-words text-[17px] leading-snug text-[var(--color-ink)] sm:text-[19px]" aria-hidden={!busy} data-dialogue-line>
                {busy ? (
                  <span style={{ fontFamily: "var(--font-ui)" }} className="flex items-center gap-2 text-sm text-[var(--color-ink-mute)]">
                    {t("play.writing")} <LoadingDots />
                  </span>
                ) : (
                  <>
                    {head}
                    {!done && <span ref={caret} className="bubble-caret" />}
                    {space}
                    {rest && <span className="invisible">{rest}</span>}
                    {done && more && (
                      <span className="ml-1.5 inline-block animate-bob text-[13px] text-[var(--color-label)]" aria-hidden>
                        ▼
                      </span>
                    )}
                  </>
                )}
              </span>
            </span>
          </button>
          {note && (
            <p role="status" className="px-4 pb-2 text-sm text-[var(--color-coral-deep)] sm:px-5">
              {note}
            </p>
          )}
          {extra && <div className="flex flex-col gap-2 px-4 pb-3 sm:px-5">{extra}</div>}
        </div>
        {talk && (
          <div className="flex min-h-[3rem] shrink flex-col overflow-y-auto overscroll-contain border-t border-[var(--color-line)] empty:hidden" data-dock-talk>
            {talk}
          </div>
        )}
      </div>

      {/* Controls: cast on the left, story actions on the right (Talk is the one primary). */}
      <div className={`flex shrink-0 gap-2 ${phone ? "mt-auto flex-col" : "items-center justify-between"}`} data-play-controls>
        {!talking && (
          <div role="group" aria-label={t("play.controls")} className="flex min-w-0 items-center gap-1" data-control-pad>
            <div role="group" aria-label={t("play.castBar.label")} className="flex shrink-0 items-center gap-1.5 overflow-x-auto p-0.5 [scrollbar-width:none]" data-cast-focus>
              {cast.map((c) => {
                const away = elsewhere(c.id);
                const sel = c.id === selectedId;
                const name = c.name.trim() || unnamed;
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={castDisabled}
                    onClick={() => !away && onSelect(c.id)}
                    aria-label={`${name}: ${away ? t("play.castBar.elsewhere") : t("play.castBar.here")}`}
                    aria-pressed={sel}
                    title={`${name} · ${activity ? activity(c.id) : (away ?? "")}`}
                    data-focus-character={c.id}
                    data-elsewhere={away ? "" : undefined}
                    className={`px-focus relative size-11 shrink-0 overflow-hidden rounded-[4px] bg-[var(--color-surface)] disabled:cursor-not-allowed ${sel ? "ring-2 ring-[var(--color-label)]" : "opacity-70 hover:opacity-100"} ${away ? "opacity-35 grayscale" : ""}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- pixel portrait */}
                    <img src={portrait(c)} alt="" width={44} height={44} draggable={false} className="pixelated size-full object-cover" />
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={onInfo} disabled={!selected} className="cine-quiet min-w-0" aria-label={t("play.sidebar.open")} data-character-info-toggle>
              <span className="cine-pixel truncate text-[15px] font-semibold text-[var(--color-ink)]">{selected ? selected.name.trim() || unnamed : "—"}</span>
              {mood && !phone && <span className="truncate text-[var(--color-ink-mute)]">{mood}</span>}
              <PixelIcon name="user" size={12} className="shrink-0 text-[var(--color-ink-mute)]" />
            </button>
            {onTalkTo && (
              <button type="button" onClick={onTalkTo} className={`cine-quiet shrink-0 ${phone ? "ml-auto" : ""}`} data-talk-to>
                <PixelIcon name="chat" size={12} />
                {t("talk.chooseButton")}
              </button>
            )}
          </div>
        )}
        {!talking && (
          <div className={`flex items-center gap-1 ${phone ? "w-full" : "shrink-0"}`}>
            {SECONDARY.map(({ id }) => (
              <button
                key={id}
                type="button"
                disabled={disabled}
                onClick={() => onAction(id)}
                title={hintFor(id)}
                className={`cine-quiet ${phone ? "min-h-11 flex-1 justify-center px-2" : ""}`}
                data-action={id}
              >
                {t(`play.actions.${id}`)}
              </button>
            ))}
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAction("talk")}
              title={hintFor("talk")}
              className={`cine-primary ${phone ? "min-h-12 flex-[1.4]" : "ml-2"}`}
              data-action="talk"
            >
              <PixelIcon name="chat" size={12} />
              {t("play.actions.talk")}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
