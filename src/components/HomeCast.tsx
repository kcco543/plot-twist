"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { getCharacterArt } from "@/assets/manifest";
import { useI18n } from "@/i18n";
import type { FrameEdit } from "@/lib/sprites/frames";
import { LiveSprite, type LiveSpriteHandle } from "./LiveSprite";

/**
 * HOME CAST — Mira, Wren and Tobi standing on the title screen's grass.
 * --------------------------------------------------------------------------
 * Each one reacts in character when clicked, tapped or activated with the
 * keyboard (Enter / Space), and every so often two of them interact on
 * their own. Personalities come from the sample cast (lib/mind/scenarios.ts):
 *
 *   Mira  — quiet and careful: blushes, looks down, turns away, waves shyly.
 *   Wren  — proud, dry, secretly fond of Mira: a brief look, a nod, a blush.
 *   Tobi  — loud and quick: jumps, waves, laughs at his own jokes.
 *
 * Animations are pixel frames (LiveSprite), not CSS stretching. Their eyes
 * follow the pointer on devices that have one. With reduced motion they only
 * blink and change faces; nobody jumps and nothing happens on its own.
 */

type Id = "mira" | "wren" | "tobi";
type Beat = { who: Id; clip?: Parameters<LiveSpriteHandle["play"]>[0]; say?: string; hold?: FrameEdit[]; delay?: number };

const CAST: { id: Id; art: number; blink: [number, number] }[] = [
  { id: "mira", art: 1, blink: [1800, 4200] },
  { id: "wren", art: 2, blink: [3200, 6400] },
  { id: "tobi", art: 0, blink: [2200, 5000] },
];
// Left to right: Mira, Wren, Tobi. Who stands to whose left decides which way they look.
const ORDER: Id[] = ["mira", "wren", "tobi"];
const toward = (from: Id, to: Id): FrameEdit => (ORDER.indexOf(to) < ORDER.indexOf(from) ? "lookLeft" : "lookRight");

/** What happens on the 1st, 2nd, 3rd… click (it cycles), per character. */
const ON_CLICK: Record<Id, Beat[][]> = {
  mira: [
    [{ who: "mira", clip: "blush", say: "home.cast.mira.0" }],
    [{ who: "mira", clip: "turn", say: "home.cast.mira.1" }],
    [{ who: "mira", clip: "wave", say: "home.cast.mira.2" }, { who: "wren", clip: "blush", hold: [toward("wren", "mira")], delay: 500 }],
  ],
  wren: [
    [{ who: "wren", clip: "nod", say: "home.cast.wren.0" }],
    [{ who: "wren", clip: "glanceLeft", say: "home.cast.wren.1" }, { who: "mira", clip: "blink", hold: [toward("mira", "wren")], delay: 300 }],
    [{ who: "wren", clip: "surprised", say: "home.cast.wren.2" }, { who: "tobi", clip: "laugh", delay: 450 }],
  ],
  tobi: [
    [{ who: "tobi", clip: "jump", say: "home.cast.tobi.0" }],
    [{ who: "tobi", clip: "wave", say: "home.cast.tobi.1" }, { who: "wren", clip: "sigh", hold: [toward("wren", "tobi")], delay: 600 }],
    [{ who: "tobi", clip: "laugh", say: "home.cast.tobi.2" }, { who: "mira", clip: "surprised", delay: 300 }],
  ],
};

/** Little scenes they play on their own. */
const AMBIENT: Beat[][] = [
  [
    { who: "tobi", clip: "jump" },
    { who: "wren", clip: "sigh", hold: ["lookRight"], say: "home.cast.ambient.showOff", delay: 500 },
  ],
  [
    { who: "wren", clip: "glanceLeft" },
    { who: "mira", clip: "glanceRight", delay: 700 },
    { who: "wren", clip: "blush", hold: ["lookRight"], delay: 1300 },
  ],
  [
    { who: "tobi", clip: "wave", say: "home.cast.ambient.hey" },
    { who: "mira", clip: "blush", hold: ["lookRight"], delay: 700 },
  ],
  [
    { who: "mira", clip: "glanceLeft" },
    { who: "mira", clip: "glanceRight", delay: 1700 },
  ],
  [
    { who: "tobi", clip: "laugh", say: "home.cast.ambient.joke" },
    { who: "wren", clip: "turn", delay: 400 },
  ],
];

const BUBBLE_MS = 2400;

export function HomeCast({ reducedMotion }: { reducedMotion: boolean }) {
  const { t, tx } = useI18n();
  const refs = useRef<Record<Id, LiveSpriteHandle | null>>({ mira: null, wren: null, tobi: null });
  const counts = useRef<Record<Id, number>>({ mira: 0, wren: 0, tobi: 0 });
  const [bubble, setBubble] = useState<{ who: Id; key: string; n: number } | null>(null);
  const [holds, setHolds] = useState<Record<Id, FrameEdit[]>>({ mira: [], wren: [], tobi: [] });
  const [gaze, setGaze] = useState<FrameEdit | null>(null);
  const lastAction = useRef(0);
  const timers = useRef<number[]>([]);
  const box = useRef<HTMLDivElement>(null);

  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const run = useCallback(
    (beats: Beat[]) => {
      lastAction.current = performance.now();
      for (const b of beats) {
        later(b.delay ?? 0, () => {
          if (b.hold) setHolds((h) => ({ ...h, [b.who]: b.hold! }));
          if (b.say) setBubble((prev) => ({ who: b.who, key: b.say!, n: (prev?.n ?? 0) + 1 }));
          const done = b.clip ? refs.current[b.who]?.play(b.clip) : Promise.resolve();
          // Held looks last a moment after the clip, then everyone faces the player again.
          Promise.resolve(done).then(() => later(900, () => setHolds((h) => ({ ...h, [b.who]: [] }))));
        });
      }
    },
    [],
  );

  // Clear the speech bubble a moment after it appears.
  useEffect(() => {
    if (!bubble) return;
    const id = window.setTimeout(() => setBubble(null), BUBBLE_MS);
    return () => window.clearTimeout(id);
  }, [bubble]);

  // Small scenes on their own, only when nobody has clicked for a while.
  useEffect(() => {
    if (reducedMotion) return;
    let i = Math.floor(Math.random() * AMBIENT.length);
    const id = window.setInterval(() => {
      if (document.hidden || performance.now() - lastAction.current < 6000) return;
      run(AMBIENT[i++ % AMBIENT.length]);
    }, 8500);
    return () => window.clearInterval(id);
  }, [reducedMotion, run]);

  useEffect(() => () => timers.current.forEach((x) => window.clearTimeout(x)), []);

  // Eyes follow a mouse pointer (not touch: there is no hover there).
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const move = (e: PointerEvent) => {
      const r = box.current?.getBoundingClientRect();
      if (!r) return;
      const mid = r.left + r.width / 2;
      setGaze(e.clientX < mid - r.width * 0.75 ? "lookLeft" : e.clientX > mid + r.width * 0.75 ? "lookRight" : null);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const poke = (id: Id) => {
    const list = ON_CLICK[id];
    run(list[counts.current[id]++ % list.length]);
  };
  return (
    <div ref={box} className="home-cast relative flex items-end justify-center gap-1 sm:gap-3" data-home-cast>
      {CAST.map((c) => {
        const name = tx(`home.cast.${c.id}.name`);
        const hold = holds[c.id].length ? holds[c.id] : gaze ? [gaze] : [];
        return (
          <button
            key={c.id}
            type="button"
            className="home-cast-actor px-focus relative"
            aria-label={t("home.cast.greet", { name })}
            onClick={() => poke(c.id)}
            data-cast={c.id}
          >
            {bubble?.who === c.id && (
              <span key={bubble.n} className="bubble absolute bottom-full left-1/2 z-20 mb-1 -translate-x-1/2 whitespace-nowrap">
                <span className="bubble-body block px-2 py-1 font-head text-sm font-bold text-ink">{tx(bubble.key)}</span>
              </span>
            )}
            <span className="home-cast-shadow" aria-hidden />
            <LiveSprite
              ref={(h) => {
                refs.current[c.id] = h;
              }}
              src={getCharacterArt(c.art).sprite.src}
              hold={hold}
              blinkEvery={c.blink}
              reducedMotion={reducedMotion}
              className="relative z-10 size-16 sm:size-24"
              style={{ transition: "none" } as CSSProperties}
            />
            <span className="home-cast-name">{name}</span>
          </button>
        );
      })}
      {/* One polite live region so screen readers hear what was said. */}
      <span role="status" className="sr-only">
        {bubble ? `${t(`home.cast.${bubble.who}.name`)}: ${tx(bubble.key)}` : ""}
      </span>
    </div>
  );
}
