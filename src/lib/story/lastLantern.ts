/**
 * THE LAST LANTERN — the built-in playable story.
 * --------------------------------------------------------------------------
 * A three-to-five-minute story in the Otherworld Lantern House with the
 * sample cast (lib/mind/scenarios.ts): Mira (quiet cartographer, played by
 * the player), Wren (proud island guard, secretly fond of Mira, Tobi's rival)
 * and Tobi (loud sky courier who cut Wren's lane in the storm race).
 *
 *   intro → explore (lantern · window · shelf · cushion · Wren · Tobi …)
 *         → the lantern goes out → one of three endings
 *
 * This file is pure data + rules (no React, no DOM), so every route through
 * the story is tested (tests/lastLantern.test.ts). The story screen
 * (app/story) plays it on the real game stage: the same StageSim walking and
 * collision, emotion effects, relationship bonds (Bond: affinity / trust)
 * and interactive objects as Play Mode. Nothing here touches a world save.
 *
 * Text lives in the locale files under "lantern.*". Player-facing words are
 * never built from pieces, so both languages read naturally.
 */
import type { Bond } from "../types";
import type { Emotion } from "../emotion/emotions";
import type { ClipId } from "../sprites/frames";

export type CastId = "mira" | "wren" | "tobi";
export type Speaker = CastId | "narrator";
export const PLAYER: CastId = "mira";
export const CAST_IDS: CastId[] = ["mira", "wren", "tobi"];

/** Where things stand, in the Lantern House's art pixels (feet positions). */
export const SPOTS = {
  mira: { x: 150, y: 170 },
  wren: { x: 74, y: 162 },
  tobiDoor: { x: 282, y: 156 },
  tobi: { x: 214, y: 164 },
  lanternWren: { x: 54, y: 168 },
  lanternTobi: { x: 56, y: 182 },
  cushionWren: { x: 118, y: 170 },
  cushionTobi: { x: 140, y: 172 },
} as const;

export type Lantern = "flicker" | "out" | "lit" | "star";

/** Something that happens on stage when a line starts. */
export type Cue =
  | { walk: CastId; to: { x: number; y: number } }
  | { face: CastId; toward: CastId }
  | { sit: CastId }
  | { lantern: Lantern };

export type Line = {
  who: Speaker;
  key: string;
  emotion?: Emotion;
  clip?: ClipId;
  cues?: Cue[];
};

export type Flag =
  | "lantern"
  | "storm"
  | "resin"
  | "cushion"
  | "wrenTalked"
  | "tobiTalked"
  | "wrenSoftened"
  | "sidedWren"
  | "wrenOpened"
  | "tobiWillConfess"
  | "keptSecret"
  | "scoldedTobi"
  | "wrenWaited"
  | "climax";

export type PairKey = "mira|wren" | "mira|tobi" | "tobi|wren";
export const pairKey = (a: CastId, b: CastId): PairKey => [a, b].sort().join("|") as PairKey;

export type Effect = { flag?: Flag; bond?: { pair: [CastId, CastId]; affinity?: number; trust?: number } };

export type Choice = { key: string; when?: (s: LanternState) => boolean; effects?: Effect[]; next: NodeId };

export type Node = {
  lines: Line[];
  effects?: Effect[];
  choices?: Choice[];
  /** Where the story goes after the lines (and no choice). Missing = back to exploring. */
  next?: NodeId | ((s: LanternState) => NodeId);
};

export type EndingId = "together" | "star" | "dark";
export const ENDINGS: EndingId[] = ["together", "star", "dark"];

export type LanternState = {
  flags: Flag[];
  bonds: Record<PairKey, Bond>;
  lantern: Lantern;
  ending: EndingId | null;
};

/** Where the three start (their written relationships). */
export const START_BONDS: Record<PairKey, Bond> = {
  "mira|wren": { affinity: 40, trust: 45 },
  "mira|tobi": { affinity: 5, trust: 0 },
  "tobi|wren": { affinity: -35, trust: -30 },
};

export const startState = (): LanternState => ({ flags: [], bonds: structuredClone(START_BONDS), lantern: "flicker", ending: null });

const clamp = (n: number) => Math.max(-100, Math.min(100, n));

/** Apply effects (pure: returns a new state). */
export function applyEffects(s: LanternState, effects: Effect[] = []): LanternState {
  let next = s;
  for (const e of effects) {
    if (e.flag && !next.flags.includes(e.flag)) next = { ...next, flags: [...next.flags, e.flag] };
    if (e.bond) {
      const k = pairKey(...e.bond.pair);
      const b = next.bonds[k];
      next = { ...next, bonds: { ...next.bonds, [k]: { affinity: clamp(b.affinity + (e.bond.affinity ?? 0)), trust: clamp(b.trust + (e.bond.trust ?? 0)) } } };
    }
  }
  return next;
}

export const has = (s: LanternState, f: Flag) => s.flags.includes(f);
const bond = (a: CastId, b: CastId, affinity = 0, trust = 0): Effect => ({ bond: { pair: [a, b], affinity, trust } });

const L = (who: Speaker, key: string, more: Omit<Line, "who" | "key"> = {}): Line => ({ who, key: `lantern.${key}`, ...more });

export type NodeId = string;

export const NODES: Record<NodeId, Node> = {
  intro: {
    lines: [
      L("narrator", "intro.0", { cues: [{ lantern: "flicker" }] }),
      L("narrator", "intro.1"),
      L("wren", "intro.2", { emotion: "anxious", clip: "glanceLeft" }),
      L("tobi", "intro.3", { emotion: "excited", clip: "wave", cues: [{ walk: "tobi", to: SPOTS.tobi }] }),
      L("wren", "intro.4", { emotion: "angry", cues: [{ face: "wren", toward: "tobi" }] }),
      L("tobi", "intro.5", { emotion: "surprised", clip: "surprised" }),
      L("mira", "intro.6", { clip: "glanceLeft" }),
    ],
  },

  lantern: {
    effects: [{ flag: "lantern" }],
    lines: [L("mira", "lantern.0", { emotion: "sad" }), L("narrator", "lantern.1", { cues: [{ lantern: "flicker" }] }), L("wren", "lantern.2", { emotion: "anxious" })],
  },
  lanternAgain: { lines: [L("mira", "lanternAgain.0", { clip: "sigh" })] },

  window: {
    effects: [{ flag: "storm" }],
    lines: [L("narrator", "window.0"), L("mira", "window.1", { emotion: "anxious" }), L("tobi", "window.2", { emotion: "anxious" })],
  },
  windowAgain: { lines: [L("mira", "windowAgain.0")] },

  shelf: {
    effects: [{ flag: "resin" }],
    lines: [L("narrator", "shelf.0"), L("mira", "shelf.1", { emotion: "confused" })],
  },
  shelfAgain: { lines: [L("mira", "shelfAgain.0")] },

  cushion: {
    effects: [{ flag: "cushion" }],
    lines: [L("mira", "cushion.0", { cues: [{ sit: "mira" }] })],
  },
  cushionWren: {
    effects: [{ flag: "cushion" }, { flag: "wrenWaited" }, bond("mira", "wren", 10, 5)],
    lines: [
      L("mira", "cushionWren.0", { cues: [{ sit: "mira" }, { walk: "wren", to: SPOTS.cushionWren }] }),
      L("wren", "cushionWren.1", { emotion: "embarrassed", clip: "blush" }),
      L("mira", "cushionWren.2"),
      L("wren", "cushionWren.3", { emotion: "affectionate", clip: "glanceLeft" }),
    ],
  },
  cushionAgain: { lines: [L("mira", "cushionAgain.0", { cues: [{ sit: "mira" }] })] },

  door: { lines: [L("narrator", "door.0")] },
  plant: { lines: [L("mira", "plant.0")] },

  wren: {
    effects: [{ flag: "wrenTalked" }],
    lines: [L("wren", "wren.0", { emotion: "frustrated", cues: [{ face: "wren", toward: "mira" }] })],
    choices: [
      { key: "lantern.wren.choiceSoft", next: "wrenSoft", effects: [{ flag: "wrenSoftened" }, bond("tobi", "wren", 8, 6), bond("mira", "wren", 0, 6)] },
      { key: "lantern.wren.choiceSide", next: "wrenSide", effects: [{ flag: "sidedWren" }, bond("mira", "wren", 8, 0), bond("tobi", "wren", -10, -6), bond("mira", "tobi", -6, -4)] },
      { key: "lantern.wren.choiceQuiet", next: "wrenQuiet", effects: [{ flag: "wrenOpened" }, bond("mira", "wren", 4, 8)] },
    ],
  },
  wrenSoft: {
    lines: [L("wren", "wrenSoft.0", { emotion: "surprised", clip: "surprised" }), L("mira", "wrenSoft.1"), L("wren", "wrenSoft.2", { emotion: "confused", clip: "glanceRight" })],
  },
  wrenSide: {
    lines: [L("wren", "wrenSide.0", { emotion: "happy", clip: "nod" }), L("tobi", "wrenSide.1", { emotion: "sad", clip: "sigh" })],
  },
  wrenQuiet: {
    lines: [L("wren", "wrenQuiet.0", { emotion: "embarrassed", clip: "blush" }), L("wren", "wrenQuiet.1", { emotion: "anxious" })],
  },
  wrenAgain: { lines: [L("wren", "wrenAgain.0", { clip: "nod" })] },

  tobi: {
    effects: [{ flag: "tobiTalked" }],
    lines: [L("tobi", "tobi.0", { emotion: "anxious", cues: [{ face: "tobi", toward: "mira" }] }), L("tobi", "tobi.1", { emotion: "anxious", clip: "glanceLeft" })],
    choices: [
      { key: "lantern.tobi.choiceConfess", next: "tobiConfess", effects: [{ flag: "tobiWillConfess" }, bond("mira", "tobi", 6, 10)] },
      { key: "lantern.tobi.choiceSecret", next: "tobiSecret", effects: [{ flag: "keptSecret" }, bond("mira", "tobi", 8, 4), bond("mira", "wren", 0, -4)] },
      { key: "lantern.tobi.choiceScold", next: "tobiScold", effects: [{ flag: "scoldedTobi" }, bond("mira", "tobi", -8, -2)] },
    ],
  },
  tobiConfess: { lines: [L("tobi", "tobiConfess.0", { emotion: "surprised", clip: "surprised" }), L("tobi", "tobiConfess.1", { emotion: "happy", clip: "nod" })] },
  tobiSecret: { lines: [L("tobi", "tobiSecret.0", { emotion: "excited", clip: "jump" }), L("wren", "tobiSecret.1", { emotion: "confused", clip: "glanceRight" })] },
  tobiScold: { lines: [L("tobi", "tobiScold.0", { emotion: "angry", clip: "surprised" }), L("tobi", "tobiScold.1", { emotion: "sad", clip: "sigh" })] },
  tobiAgain: { lines: [L("tobi", "tobiAgain.0", { emotion: "anxious", clip: "jump" })] },

  climax: {
    effects: [{ flag: "climax" }],
    lines: [
      L("narrator", "climax.0", { cues: [{ lantern: "out" }] }),
      L("tobi", "climax.1", { emotion: "surprised", clip: "surprised" }),
      L("wren", "climax.2", { emotion: "anxious", cues: [{ walk: "wren", to: SPOTS.lanternWren }] }),
      L("narrator", "climax.3"),
    ],
    choices: [
      { key: "lantern.climax.choiceFix", when: (s) => has(s, "resin"), next: "fixTogether" },
      { key: "lantern.climax.choiceStar", next: "giveStar" },
      { key: "lantern.climax.choiceDark", next: "sitInDark" },
    ],
  },

  // Mending works only if Wren and Tobi can stand each other by now.
  fixTogether: {
    lines: [L("mira", "fixTogether.0", { cues: [{ walk: "tobi", to: SPOTS.lanternTobi }] })],
    next: (s) => (canMendTogether(s) ? "fixTogetherWorks" : "fixFails"),
  },
  fixFails: {
    lines: [L("tobi", "fixFails.0", { emotion: "anxious" }), L("wren", "fixFails.1", { emotion: "angry", clip: "turn" }), L("narrator", "fixFails.2")],
    next: "sitInDark",
  },
  giveStar: {
    effects: [bond("mira", "wren", 12, 6), bond("mira", "tobi", 10, 8)],
    lines: [
      L("narrator", "giveStar.0", { cues: [{ walk: "mira", to: { x: 50, y: 178 } }] }),
      L("mira", "giveStar.1", { emotion: "sad" }),
      L("narrator", "giveStar.2", { cues: [{ lantern: "star" }] }),
      L("tobi", "giveStar.3", { emotion: "excited", clip: "jump" }),
    ],
    next: (s) => (s.bonds["mira|wren"].affinity >= 55 || has(s, "wrenWaited") ? ("starWren") : ("starEnd")),
  },
  sitInDark: {
    effects: [bond("tobi", "wren", 12, 10), bond("mira", "wren", 4, 4), bond("mira", "tobi", 4, 4)],
    lines: [
      L("narrator", "sitInDark.0", { cues: [{ walk: "mira", to: { x: 100, y: 168 } }, { walk: "wren", to: SPOTS.cushionWren }, { walk: "tobi", to: SPOTS.cushionTobi }] }),
      L("tobi", "sitInDark.1", { emotion: "sad", clip: "sigh" }),
      L("wren", "sitInDark.2", { clip: "glanceRight" }),
      L("tobi", "sitInDark.3", { emotion: "surprised", clip: "surprised" }),
      L("narrator", "sitInDark.4"),
    ],
    next: () => "endDark",
  },

  // Final beats of each ending.
  fixTogetherWorks: {
    effects: [bond("tobi", "wren", 30, 25), bond("mira", "tobi", 6, 6)],
    lines: [
      L("tobi", "fixWorks.0", { emotion: "anxious", cues: [{ face: "tobi", toward: "wren" }] }),
      L("wren", "fixWorks.1", { emotion: "happy", clip: "nod" }),
      L("tobi", "fixWorks.2", { emotion: "embarrassed", clip: "blush" }),
      L("wren", "fixWorks.3", { emotion: "happy" }),
      L("narrator", "fixWorks.4", { cues: [{ lantern: "lit" }] }),
      L("tobi", "fixWorks.5", { emotion: "excited", clip: "laugh" }),
    ],
    next: () => "endTogether",
  },
  starWren: {
    lines: [L("wren", "starWren.0", { emotion: "affectionate", clip: "blush" }), L("wren", "starWren.1", { emotion: "embarrassed", clip: "turn" })],
    next: () => "endStar",
  },
  starEnd: { lines: [L("wren", "starEnd.0", { emotion: "happy", clip: "nod" })], next: () => "endStar" },
  endTogether: { lines: [], next: () => "end" },
  endStar: { lines: [], next: () => "end" },
  endDark: { lines: [], next: () => "end" },
};

export const ENDING_OF: Record<string, EndingId> = { endTogether: "together", endStar: "star", endDark: "dark" };

/** Wren and Tobi mend the glass together only if they're no longer enemies. */
export function canMendTogether(s: LanternState): boolean {
  const b = s.bonds["tobi|wren"];
  return (has(s, "tobiWillConfess") || has(s, "wrenSoftened")) && b.affinity > -30 && !(has(s, "sidedWren") && has(s, "scoldedTobi"));
}

export const node = (id: string): Node | undefined => NODES[id];

/** Things Mira can interact with in the Lantern House (stage object ids + characters). */
export type Target = "lantern" | "window" | "potion-shelf" | "cushion" | "door" | "plant" | "wren" | "tobi";

/** Which scene an interaction opens, given what has happened so far. */
export function sceneFor(s: LanternState, target: Target): NodeId {
  switch (target) {
    case "lantern":
      return has(s, "lantern") ? "lanternAgain" : "lantern";
    case "window":
      return has(s, "storm") ? "windowAgain" : "window";
    case "potion-shelf":
      return has(s, "resin") ? "shelfAgain" : "shelf";
    case "cushion":
      if (!has(s, "wrenWaited") && (has(s, "wrenSoftened") || has(s, "wrenOpened"))) return "cushionWren";
      return has(s, "cushion") ? "cushionAgain" : "cushion";
    case "door":
      return "door";
    case "plant":
      return "plant";
    case "wren":
      return has(s, "wrenTalked") ? "wrenAgain" : "wren";
    case "tobi":
      return has(s, "tobiTalked") ? "tobiAgain" : "tobi";
  }
}

/** The climax starts once Mira has seen the lantern and spoken with both of them. */
export const readyForClimax = (s: LanternState) => !has(s, "climax") && has(s, "lantern") && has(s, "wrenTalked") && has(s, "tobiTalked");

/** What to do after a node's lines (and choice, if any) are done. */
export function after(s: LanternState, id: string): string | null {
  const n = node(id);
  const next = typeof n?.next === "function" ? n.next(s) : n?.next;
  if (next) return next;
  return readyForClimax(s) ? "climax" : null;
}

/** Choices that are open right now. */
export const choicesOf = (s: LanternState, id: string) => (node(id)?.choices ?? []).filter((c) => !c.when || c.when(s));

/** The three threads the player is following (shown as quiet pips, not instructions). */
export const progressOf = (s: LanternState) => ({ lantern: has(s, "lantern"), wren: has(s, "wrenTalked"), tobi: has(s, "tobiTalked") });

/** Every i18n key the story uses (for tests). */
export function allKeys(): string[] {
  const keys = new Set<string>();
  for (const n of Object.values(NODES)) {
    n.lines.forEach((l) => keys.add(l.key));
    n.choices?.forEach((c) => keys.add(c.key));
  }
  for (const e of ENDINGS) {
    keys.add(`lantern.endings.${e}.title`);
    keys.add(`lantern.endings.${e}.text`);
  }
  return [...keys];
}
