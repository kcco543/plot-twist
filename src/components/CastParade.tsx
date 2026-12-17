"use client";

import { useState, type CSSProperties } from "react";
import { characterArt } from "@/assets/manifest";
import { useI18n } from "@/i18n";

const SPOTS = [
  { left: "6%", sprite: 0, delay: 0, flip: false, phone: false },
  { left: "19%", sprite: 4, delay: 380, flip: true, phone: true },
  { left: "35%", sprite: 2, delay: 760, flip: false, phone: true },
  { left: "65%", sprite: 1, delay: 200, flip: true, phone: true },
  { left: "81%", sprite: 5, delay: 560, flip: false, phone: true },
  { left: "94%", sprite: 3, delay: 940, flip: true, phone: false },
];

export function CastParade() {
  const { t, tl } = useI18n();
  const [reaction, setReaction] = useState<{ index: number; count: number } | null>(null);
  const lines = tl("polish.reactions");
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[3%] z-[15] h-0">
      {SPOTS.map((s, i) => (
        <button type="button" key={i}
          aria-label={t("polish.greet", { n: i + 1 })}
          onClick={() => setReaction((r) => ({ index: i, count: (r?.count ?? 0) + 1 }))}
          className={`parade-actor px-focus absolute bottom-0 ${s.phone ? "" : "hidden sm:block"}`}
          style={{ left: s.left, "--bob-delay": `${s.delay}ms` } as CSSProperties}>
          {reaction?.index === i && <span role="status" className="bubble absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap"><span className="bubble-body block px-2 py-1 font-head text-sm font-bold text-rose">{lines[i]}</span></span>}
          <span className="parade-shadow" />
          <span key={reaction?.index === i ? reaction.count : "idle"} className={`relative z-10 block ${reaction?.index === i ? "parade-react" : "parade-sprite"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={characterArt[s.sprite].sprite.src} alt="" draggable={false} className="pixelated block size-16 sm:size-24" style={s.flip ? { transform: "scaleX(-1)" } : undefined} />
          </span>
        </button>
      ))}
    </div>
  );
}
