import { describe, expect, it } from "vitest";
import en from "@/i18n/locales/en.json";
import zh from "@/i18n/locales/zh-CN.json";
import { ENDINGS, ENDING_OF, NODES, after, allKeys, applyEffects, canMendTogether, choicesOf, node, readyForClimax, sceneFor, startState, type LanternState, type Target } from "@/lib/story/lastLantern";

const lookup = (obj: unknown, key: string) => key.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);

/** Play a node (its effects, then the chosen option) and follow `after` until the story needs the player again. */
function play(s: LanternState, id: string, pick: (choices: { key: string }[]) => number = () => 0): { s: LanternState; at: string | null } {
  let cur: string | null = id;
  while (cur) {
    if (ENDING_OF[cur]) return { s: { ...s, ending: ENDING_OF[cur] }, at: cur };
    const n = node(cur)!;
    s = applyEffects(s, n.effects);
    const choices = choicesOf(s, cur);
    if (choices.length) {
      const c = choices[pick(choices)];
      s = applyEffects(s, c.effects);
      cur = c.next;
      continue;
    }
    cur = after(s, cur);
  }
  return { s, at: null };
}
const choose = (key: string) => (cs: { key: string }[]) => Math.max(0, cs.findIndex((c) => c.key.endsWith(key)));

function explore(targets: [Target, string?][]) {
  let s = startState();
  s = play(s, "intro").s;
  let last: ReturnType<typeof play> = { s, at: null };
  for (const [t, choice] of targets) {
    last = play(last.s, sceneFor(last.s, t), choice ? choose(choice) : undefined);
    if (last.at) return last;
  }
  return last;
}

describe("The Last Lantern", () => {
  it("has every line in both languages", () => {
    for (const k of allKeys()) {
      expect(typeof lookup(en, k), `en ${k}`).toBe("string");
      expect(typeof lookup(zh, k), `zh ${k}`).toBe("string");
    }
  });

  it("every node it can move to exists", () => {
    for (const [id, n] of Object.entries(NODES)) {
      for (const c of n.choices ?? []) expect(node(c.next) ?? ENDING_OF[c.next], `${id} → ${c.next}`).toBeTruthy();
      if (typeof n.next === "string") expect(node(n.next)).toBeTruthy();
    }
  });

  it("starts exploring after the intro and waits for the lantern, Wren and Tobi before the climax", () => {
    const s = play(startState(), "intro").s;
    expect(readyForClimax(s)).toBe(false);
    const r = explore([["lantern"], ["wren", "Soft"]]);
    expect(r.at).toBeNull();
    expect(readyForClimax(r.s)).toBe(false);
  });

  it("reaches 'Two Hands, One Light' when Mira helps them make peace and found the resin", () => {
    const before = explore([["potion-shelf"], ["lantern"], ["wren", "Soft"]]).s;
    expect(canMendTogether(applyEffects(before, [{ flag: "tobiWillConfess" }]))).toBe(true);
    // Talking to Tobi is the last thread: the climax follows, and its first choice (mend) is taken.
    const end = explore([["potion-shelf"], ["lantern"], ["wren", "Soft"], ["tobi", "Confess"]]);
    expect(end.s.ending).toBe("together");
    expect(end.s.bonds["tobi|wren"].affinity).toBeGreaterThan(before.bonds["tobi|wren"].affinity);
  });

  it("mending fails when Mira took sides against Tobi, and the night ends in the dark", () => {
    let s = explore([["potion-shelf"], ["lantern"], ["wren", "Side"]]).s;
    s = play(s, "tobi", choose("Scold")).s; // the climax follows
    expect(canMendTogether(s)).toBe(false);
    const end = play(s, "climax", choose("Fix"));
    expect(end.s.ending).toBe("dark");
  });

  it("can't offer mending without having found the resin", () => {
    const s = explore([["lantern"], ["wren", "Quiet"]]).s;
    expect(choicesOf(s, "climax").map((c) => c.key)).not.toContain("lantern.climax.choiceFix");
  });

  it("giving the star always relights the lantern; Wren almost says it if they grew close", () => {
    const close = explore([["wren", "Quiet"], ["cushion"], ["lantern"], ["tobi", "Secret"]]);
    expect(close.s.flags).toContain("wrenWaited");
    const end = play(close.s, "climax", choose("Star"));
    expect(end.s.ending).toBe("star");
    expect(end.s.bonds["mira|wren"].affinity).toBeGreaterThan(40);
  });

  it("all three endings are reachable", () => {
    const found = new Set<string>();
    for (const pick of ["Fix", "Star", "Dark"]) {
      const s = explore([["potion-shelf"], ["lantern"], ["wren", "Soft"], ["tobi", "Confess"]]).s;
      const end = play(s, "climax", choose(pick));
      if (end.s.ending) found.add(end.s.ending);
    }
    expect([...found].sort()).toEqual([...ENDINGS].sort());
  });

  it("is pure: effects return new state and never change the start values", () => {
    const s = startState();
    const t = applyEffects(s, [{ flag: "lantern" }, { bond: { pair: ["wren", "tobi"], affinity: 500 } }]);
    expect(s.flags).toEqual([]);
    expect(t.bonds["tobi|wren"].affinity).toBe(100);
    expect(startState().bonds["tobi|wren"].affinity).toBe(-35);
  });
});
