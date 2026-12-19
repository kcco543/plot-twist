"use client";

import { useEffect, useRef, useState } from "react";
import { paperLook } from "@/assets/paperArt";
import { useI18n } from "@/i18n";
import { LowPolyAvatar } from "./LowPolyAvatar";
import type { LiveSpriteHandle } from "./LiveSprite";

const CAST = [
  { id: "mira", look: paperLook(1), reaction: "shy", facing: -1 },
  { id: "wren", look: paperLook(2), reaction: "nod", facing: 1 },
  { id: "tobi", look: paperLook(0), reaction: "hop", facing: -1 },
] as const;
type CastId = typeof CAST[number]["id"];

/** Floating low-poly characters are real independent buttons, never part of the planet's drag target. */
export function FloatingCast({ reducedMotion, disabled }: { reducedMotion: boolean; disabled: boolean }) {
  const { t, tx, locale } = useI18n();
  const [active, setActive] = useState<{ id: CastId; line: number; serial: number } | null>(null);
  const serial = useRef(0);
  const counts = useRef<Record<CastId, number>>({ mira: 0, wren: 0, tobi: 0 });
  const handles = useRef<Partial<Record<CastId, LiveSpriteHandle | null>>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function greet(id: CastId) {
    clearTimeout(timer.current);
    const line = counts.current[id]++ % 3;
    setActive({ id, line, serial: ++serial.current });
    if (!reducedMotion) void handles.current[id]?.play("wave");
    timer.current = setTimeout(() => setActive(null), 3800);
  }
  const zh = locale === "zh-CN";
  const speech = active ? tx(`home.cast.${active.id}.${active.line}`) : "";
  return (
    <div className="planet-floating-cast" data-reduced-motion={reducedMotion} aria-label={zh ? "点击角色互动" : "Meet the characters"}>
      {CAST.map(c => {
        const name = tx(`home.cast.${c.id}.name`);
        const reacting = active?.id === c.id;
        return <div className={`planet-cast-slot planet-cast-${c.id}`} key={c.id}>
          <button type="button" className="planet-cast-button" disabled={disabled} aria-label={t("home.cast.greet", { name })} data-cast={c.id} data-reacting={reacting} onClick={() => greet(c.id)}>
            <span className="planet-cast-float" aria-hidden="true">
              <span className="planet-cast-model" data-reaction={reacting ? c.reaction : undefined} data-beat={reacting ? active.serial % 2 : undefined}>
                <LowPolyAvatar look={c.look} facing={c.facing} floating walking={false} reducedMotion={reducedMotion} speaking={reacting} animationRef={h => { handles.current[c.id] = h; }} />
              </span>
            </span>
            <span className="planet-cast-name">{name}</span>
          </button>
          {reacting && <span className="planet-cast-speech" aria-hidden="true">{speech}</span>}
        </div>;
      })}
      <span role="status" className="sr-only">{active ? `${tx(`home.cast.${active.id}.name`)}: ${speech}` : ""}</span>
    </div>
  );
}
