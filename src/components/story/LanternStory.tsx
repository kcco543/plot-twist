"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { environmentArt, getCharacterArt } from "@/assets/manifest";
import { PixelStage, useStageSize } from "@/components/game/PixelStage";
import { SceneLabels } from "@/components/game/SceneSprites";
import { EmotionEffects } from "@/components/game/EmotionEffects";
import { AmbientLayer } from "@/components/game/AmbientLayer";
import type { LiveSpriteHandle } from "@/components/LiveSprite";
import { actorBounds, PAPER_CANVAS, paperScale } from "@/lib/avatar/stageGeometry";
import { LowPolyAvatar } from "@/components/LowPolyAvatar";
import { paperLook } from "@/assets/paperArt";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { PixelButton } from "@/components/ui/PixelButton";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { useCreateWorld } from "@/components/worlds/MyWorlds";
import { useI18n } from "@/i18n";
import { sampleCharacter } from "@/lib/mind/scenarios";
import { objectsFor, hitObject } from "@/lib/stage/objects";
import { roomFor } from "@/lib/stage/room";
import { useReducedMotion, useStageSim, useStageSnapshot } from "@/lib/stage/useStage";
import type { ActorView } from "@/lib/stage/sim";
import { useSettings } from "@/lib/settingsStore";
import { useTypewriter } from "@/lib/useTypewriter";
import { playDemo } from "@/lib/demo/demoWorld";
import type { FrameEdit } from "@/lib/sprites/frames";
import type { Emotion } from "@/lib/emotion/emotions";
import type { Character } from "@/lib/types";
import {
  CAST_IDS,
  ENDINGS,
  ENDING_OF,
  PLAYER,
  SPOTS,
  START_BONDS,
  after,
  applyEffects,
  choicesOf,
  node,
  pairKey,
  progressOf,
  sceneFor,
  startState,
  type CastId,
  type Cue,
  type EndingId,
  type Lantern,
  type LanternState,
  type PairKey,
  type Target,
} from "@/lib/story/lastLantern";

/**
 * THE LAST LANTERN — story screen (rules and text: lib/story/lastLantern.ts)
 * --------------------------------------------------------------------------
 * Plays the built-in story on the real game stage: the Otherworld Lantern
 * House, the StageSim (walking, pathfinding and collision with furniture),
 * the emotion effects and name tags of Play Mode, and live pixel sprites.
 *
 *   Exploring: tap / click the floor to walk Mira; tap a thing or a person to
 *   walk over and interact. Arrow keys walk, E interacts with what's nearest.
 *   In a scene: tap / Enter / Space continues; 1–3 picks a choice.
 *
 * No account, AI, world save or setup is involved. Found endings are kept in
 * this browser (localStorage) so the end card can show "2 of 3".
 */

const ENDINGS_KEY = "plot-twist:lantern-endings";
const ART_INDEX: Record<CastId, number> = { mira: 1, wren: 2, tobi: 0 };
const HOTSPOTS: Target[] = ["lantern", "window", "potion-shelf", "cushion"];
/** Floor gap (between feet, art px) close enough to talk without walking. */
const TOUCH_SLOP = 14;
const ROOM = roomFor("otherworld", "interior");
const OBJECTS = objectsFor("otherworld", "interior");

/** Faces held while a feeling lasts (pixel edits on the sprite). */
const FACE: Partial<Record<Emotion, FrameEdit[]>> = { embarrassed: ["blush", "lookDown"], affectionate: ["blush"], sad: ["sad", "lookDown"], anxious: ["lookDown"], frustrated: ["sad"] };

type Scene = { id: string; line: number };
type Toast = { id: number; pair: PairKey; what: "affinity" | "trust"; delta: number };

function bondDeltas(before: LanternState, after: LanternState): Omit<Toast, "id">[] {
  const out: Omit<Toast, "id">[] = [];
  for (const k of Object.keys(after.bonds) as PairKey[])
    for (const what of ["affinity", "trust"] as const) {
      const d = after.bonds[k][what] - before.bonds[k][what];
      if (d) out.push({ pair: k, what, delta: d });
    }
  return out;
}

export function LanternStory({ embedded = false, onClose }: { embedded?: boolean; onClose?: () => void } = {}) {
  const storyRoot = useRef<HTMLDivElement>(null);
  useEffect(() => { if (embedded) { storyRoot.current?.scrollIntoView({ block: "start", behavior: "instant" }); storyRoot.current?.focus({ preventScroll: true }); } }, [embedded]);
  const { t, tx, locale } = useI18n();
  const router = useRouter();
  const create = useCreateWorld();
  const settings = useSettings();
  const reducedMotion = useReducedMotion(settings.reduceMotion);

  // The cast: the sample characters with short, stable ids (positions survive a language switch).
  const cast = useMemo<Character[]>(() => CAST_IDS.map((id) => ({ ...sampleCharacter(id, locale), id })), [locale]);
  const nameOf = useCallback((id: string) => tx(`lantern.speaker.${id}`), [tx]);

  const [story, setStory] = useState<LanternState>(startState);
  const storyRef = useRef(story);
  storyRef.current = story;
  const [scene, setScene] = useState<Scene | null>(null);
  const [ending, setEnding] = useState<EndingId | null>(null);
  const [lantern, setLantern] = useState<Lantern>("flicker");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [moved, setMoved] = useState(false);
  const [found, setFound] = useState<EndingId[]>([]);
  const [run, setRun] = useState(0);
  const [faces, setFaces] = useState<Record<string, FrameEdit[]>>({});
  const sprites = useRef<Record<string, LiveSpriteHandle | null>>({});
  const pending = useRef<Target | null>(null);

  const bondOf = useCallback((a: string, b: string) => storyRef.current.bonds[pairKey(a as CastId, b as CastId)] ?? { affinity: 0, trust: 0 }, []);
  const sim = useStageSim({ cast, room: ROOM, paused: false, reducedMotion, bondOf, roomKey: "lantern-house" });
  const snap = useStageSnapshot(sim);
  // Development only: lets browser tests inspect the stage (positions, last movement results).
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") (window as unknown as { __storySim?: unknown }).__storySim = sim;
  }, [sim]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(ENDINGS_KEY) ?? "[]");
      if (Array.isArray(saved)) setFound(saved.filter((e): e is EndingId => (ENDINGS as string[]).includes(e)));
    } catch {
      /* ignore a broken value */
    }
  }, []);

  // ------------------------------------------------------------ stage set-up (and restart)
  useEffect(() => {
    sim.idle = false; // nobody wanders off: the story places people; LiveSprite keeps them breathing and blinking.
    sim.setObjects(OBJECTS);
    sim.cancelAll();
    sim.spawnAt("mira", SPOTS.mira, -1);
    sim.spawnAt("wren", SPOTS.wren, 1);
    sim.spawnAt("tobi", SPOTS.tobiDoor, -1);
    for (const id of CAST_IDS) {
      sim.setPose(id, null);
      sim.markEmotionStamp(id, 0);
    }
  }, [sim, run]);

  // ------------------------------------------------------------ running scenes
  const toast = useCallback((list: Omit<Toast, "id">[]) => {
    if (!list.length) return;
    const stamp = Date.now();
    setToasts((ts) => [...ts, ...list.map((x, i) => ({ ...x, id: stamp + i }))].slice(-4));
  }, []);
  useEffect(() => {
    if (!toasts.length) return;
    const id = window.setTimeout(() => setToasts((ts) => ts.slice(1)), 2800);
    return () => window.clearTimeout(id);
  }, [toasts]);

  const applyCue = useCallback(
    (c: Cue) => {
      if ("walk" in c) {
        sim.setPose(c.walk, null);
        sim.request({ type: "walk_to", actor: c.walk, x: c.to.x, y: c.to.y }, "event", "story");
      } else if ("face" in c) sim.request({ type: "face_target", actor: c.face, target: c.toward }, "event", "story");
      else if ("sit" in c) sim.setPose(c.sit, "sit");
      else if ("lantern" in c) setLantern(c.lantern);
    },
    [sim],
  );

  const playLine = useCallback(
    (id: string, i: number) => {
      const line = node(id)?.lines[i];
      if (!line) return;
      line.cues?.forEach(applyCue);
      if (line.who !== "narrator") {
        const who = line.who;
        // Whoever speaks turns toward Mira (or Mira toward the person she's talking with).
        if (who !== PLAYER && !line.cues?.some((c) => "face" in c && c.face === who)) sim.request({ type: "face_target", actor: who, target: PLAYER }, "event", "story");
        if (line.emotion) sim.syncEmotion(who, line.emotion, 2, Date.now());
        setFaces((f) => ({ ...f, [who]: line.emotion ? (FACE[line.emotion] ?? []) : [] }));
        if (line.clip) window.setTimeout(() => sprites.current[who]?.play(line.clip!), 60);
      }
    },
    [applyCue, sim],
  );

  const finish = useCallback(
    (id: EndingId) => {
      setScene(null);
      setEnding(id);
      setStory((s) => ({ ...s, ending: id }));
      setFound((f) => {
        const next = f.includes(id) ? f : [...f, id];
        try {
          localStorage.setItem(ENDINGS_KEY, JSON.stringify(next));
        } catch {
          /* private mode: the end card still works */
        }
        return next;
      });
    },
    [],
  );

  const startScene = useCallback(
    (id: string | null) => {
      if (!id) {
        setScene(null);
        return;
      }
      if (ENDING_OF[id]) return finish(ENDING_OF[id]);
      const n = node(id);
      if (!n) return setScene(null);
      const before = storyRef.current;
      const next = applyEffects(before, n.effects);
      storyRef.current = next;
      setStory(next);
      toast(bondDeltas(before, next));
      if (!n.lines.length) return startScene(after(next, id));
      setScene({ id, line: 0 });
      playLine(id, 0);
    },
    [finish, playLine, toast],
  );

  // The intro plays when the page opens (and after a restart).
  useEffect(() => {
    const id = window.setTimeout(() => startScene("intro"), 500);
    return () => window.clearTimeout(id);
  }, [run, startScene]);

  const current = scene ? node(scene.id)?.lines[scene.line] : undefined;
  const lineText = current ? tx(current.key) : "";
  const typer = useTypewriter(lineText, reducedMotion ? 0 : 22, { id: scene ? `${run}:${scene.id}:${scene.line}` : "none" });
  const lastLine = !!scene && scene.line >= (node(scene.id)?.lines.length ?? 1) - 1;
  const choices = useMemo(() => (scene && lastLine && typer.done ? choicesOf(story, scene.id) : []), [scene, lastLine, typer.done, story]);

  const advance = useCallback(() => {
    if (!scene) return;
    if (!typer.done) return typer.skip();
    const n = node(scene.id);
    if (!n) return;
    if (scene.line < n.lines.length - 1) {
      setScene({ id: scene.id, line: scene.line + 1 });
      playLine(scene.id, scene.line + 1);
      return;
    }
    if (choicesOf(storyRef.current, scene.id).length) return; // waiting for a choice
    startScene(after(storyRef.current, scene.id));
  }, [scene, typer, playLine, startScene]);

  const pick = useCallback(
    (i: number) => {
      const c = choices[i];
      if (!c) return;
      const before = storyRef.current;
      const next = applyEffects(before, c.effects);
      storyRef.current = next;
      setStory(next);
      toast(bondDeltas(before, next));
      startScene(c.next);
    },
    [choices, startScene, toast],
  );

  // ------------------------------------------------------------ exploring
  const exploring = !scene && !ending;

  const interact = useCallback(
    (target: Target) => {
      pending.current = null;
      if (target === "wren" || target === "tobi") sim.request({ type: "face_target", actor: PLAYER, target }, "event", "player");
      startScene(sceneFor(storyRef.current, target));
    },
    [sim, startScene],
  );

  // Arriving next to someone or at an object opens its scene.
  useEffect(() => {
    sim.onArrive = (actor, target) => {
      if (actor === PLAYER && pending.current === target) interact(target as Target);
    };
    sim.onObject = (actor, objectId) => {
      if (actor === PLAYER && pending.current === objectId) interact(objectId as Target);
    };
    sim.onWalkEnd = (actor, outcome, kind) => {
      // Couldn't get all the way there (someone in the way), or walked as near as possible: interact from here.
      if (actor === PLAYER && pending.current && (outcome === "failed" || (outcome === "arrived" && kind === "goto"))) interact(pending.current);
    };
    return () => {
      sim.onArrive = sim.onObject = null;
      sim.onWalkEnd = null;
    };
  }, [sim, interact]);

  const goTo = useCallback(
    (target: Target) => {
      setMoved(true);
      sim.setPose(PLAYER, null);
      pending.current = target;
      if (target === "wren" || target === "tobi") {
        if ((sim.gapBetween(PLAYER, target) ?? 99) < TOUCH_SLOP) return interact(target);
        const r = sim.request({ type: "approach", actor: PLAYER, target, distance: 26 }, "event", "player");
        if (!r.ok || r.note === "already_close") interact(target);
        return;
      }
      const r = sim.request({ type: "use_object", actor: PLAYER, object: target }, "event", "player");
      if (r.ok) {
        if (r.note === "already_close" || r.note === "arrived") interact(target);
        return;
      }
      // Its usual spot is taken: walk as close as the room allows, then look.
      const spot = OBJECTS.find((o) => o.id === target)?.anchors[0];
      const w = spot ? sim.request({ type: "walk_to", actor: PLAYER, x: spot.x, y: spot.y }, "event", "player") : null;
      if (!w?.ok || w.note === "arrived") interact(target);
    },
    [sim, interact],
  );

  const walk = useCallback(
    (x: number, y: number) => {
      setMoved(true);
      pending.current = null;
      sim.setPose(PLAYER, null);
      sim.request({ type: "walk_to", actor: PLAYER, x, y }, "event", "player");
    },
    [sim],
  );

  const onStagePointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!exploring) return advance();
    const r = e.currentTarget.getBoundingClientRect();
    const p = { x: ((e.clientX - r.left) / r.width) * 320, y: ((e.clientY - r.top) / r.height) * 192 };
    const person = snap.actors.find((a) => a.id !== PLAYER && Math.abs(a.x - p.x) <= actorBounds(undefined,a,{width:320,height:192}).halfW && p.y >= a.y - actorBounds(undefined,a,{width:320,height:192}).top && p.y <= a.y + 7);
    if (person) return goTo(person.id as Target);
    const o = hitObject(OBJECTS, p, 3);
    if (o && (HOTSPOTS as string[]).concat(["door", "plant"]).includes(o.id)) return goTo(o.id as Target);
    walk(p.x, Math.max(146, p.y));
  };

  // Keyboard: arrows walk, E interacts, Enter/Space continue, 1–3 choose.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (embedded && (!storyRoot.current || !storyRoot.current.contains(document.activeElement))) return;
      if (e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (ending) return;
      if (scene) {
        if (/^[1-3]$/.test(e.key) && choices.length) return pick(Number(e.key) - 1);
        if ((e.key === "Enter" || e.key === " ") && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault();
          advance();
        }
        return;
      }
      const me = sim.position(PLAYER);
      if (!me) return;
      const step: Record<string, [number, number]> = { ArrowLeft: [-18, 0], ArrowRight: [18, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] };
      if (step[e.key]) {
        e.preventDefault();
        return walk(me.x + step[e.key][0], Math.max(146, Math.min(184, me.y + step[e.key][1])));
      }
      if (e.key === "e" || e.key === "E" || e.key === "Enter") {
        // The nearest person or thing within reach.
        const near: { t: Target; d: number }[] = [
          ...snap.actors.filter((a) => a.id !== PLAYER).map((a) => ({ t: a.id as Target, d: Math.hypot(a.x - me.x, a.y - me.y) })),
          ...OBJECTS.filter((o) => (HOTSPOTS as string[]).concat(["door", "plant"]).includes(o.id)).map((o) => ({ t: o.id as Target, d: Math.min(...o.anchors.map((p) => Math.hypot(p.x - me.x, p.y - me.y))) })),
        ].sort((a, b) => a.d - b.d);
        if (near[0] && near[0].d < 60) {
          e.preventDefault();
          goTo(near[0].t);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [scene, ending, choices.length, pick, advance, sim, walk, goTo, snap.actors, embedded]);

  const restart = () => {
    setStory(startState());
    storyRef.current = startState();
    setScene(null);
    setEnding(null);
    setLantern("flicker");
    setFaces({});
    setToasts([]);
    setRun((r) => r + 1);
  };

  // ------------------------------------------------------------ render
  const speaker = current?.who ?? null;
  const progress = progressOf(story);
  const art = environmentArt.otherworld.interior;
  const me = snap.actors.find((a) => a.id === PLAYER);
  const [vh, setVh] = useState(800);
  useEffect(() => {
    const on = () => setVh(window.innerHeight);
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  const Content = embedded ? "div" : "main";
  const Heading = embedded ? "h2" : "h1";
  return (
    <div ref={storyRoot} tabIndex={embedded ? 0 : undefined} onPointerDownCapture={embedded ? (e) => { if (e.target instanceof Element && !e.target.closest("button,a,input,textarea,select")) storyRoot.current?.focus({ preventScroll: true }); } : undefined} className={`lantern-page flex flex-col ${embedded ? "lantern-embedded" : "min-h-dvh"}`} data-lantern-story>
      <header className="content-grid flex items-center justify-between gap-2 py-2" style={{ paddingTop: "max(8px, env(safe-area-inset-top, 0px))" }}>
        {embedded ? <button type="button" className="lantern-chip px-focus" onClick={onClose} aria-label={locale === "zh-CN" ? "关闭故事" : "Close story"}>← <span>{locale === "zh-CN" ? "返回" : "Back"}</span></button> : <Link href="/" className="lantern-chip px-focus" aria-label={t("lantern.home")}>
          <PixelIcon name="home" size={14} />
          <span className="hidden sm:inline">{t("lantern.home")}</span>
        </Link>}
        <Heading className="truncate font-head text-base font-bold text-ink sm:text-lg">{t("lantern.title")}</Heading>
        <div className="flex items-center gap-2">
          <button type="button" className="lantern-chip px-focus" onClick={restart} aria-label={t("lantern.restart")}>
            <PixelIcon name="undo" size={14} />
            <span className="hidden sm:inline">{t("lantern.restart")}</span>
          </button>
          <LanguageSwitch />
        </div>
      </header>

      <Content className="content-grid flex flex-1 flex-col gap-3 pb-4">
        <div className="relative">
          <PixelStage art={art} label={t("lantern.title")} frame="panel" fit="device" maxHeight={Math.max(220, vh - 280)} squareOnPhones={1} focusX={me?.x}
            overlay={
              <>
                <SceneLabels characters={cast} actors={snap.actors} selectedId={exploring ? PLAYER : null} speakingId={speaker && speaker !== "narrator" ? speaker : null} />
              </>
            }
          >
            <AmbientLayer objects={lantern === "out" ? OBJECTS.filter((o) => o.id !== "lantern") : OBJECTS} art={art} disabled={reducedMotion} />
            <LanternLight state={lantern} />
            {exploring && <Hotspots story={story} />}
            {snap.actors.map((a) => (
              <StorySprite
                key={a.id}
                a={a}
                hold={faces[a.id] ?? []}
                talking={speaker === a.id && !typer.done}
                reducedMotion={reducedMotion}
                handle={(h) => {
                  sprites.current[a.id] = h;
                }}
              />
            ))}
            <EmotionEffects actors={snap.actors} characters={cast} reducedMotion={reducedMotion} />
            {/* Tap layer over the whole room (art px). */}
            <div className="absolute inset-0" style={{ zIndex: 2000, cursor: exploring ? "pointer" : "default", touchAction: "manipulation" }} onPointerDown={onStagePointer} data-story-stage />
          </PixelStage>
          {/* Relationship changes, as they happen. */}
          <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1" aria-live="polite">
            {toasts.map((x) => {
              const [a, b] = x.pair.split("|");
              return (
                <span key={x.id} className="lantern-toast" data-up={x.delta > 0}>
                  {t("lantern.bond.change", { a: nameOf(a), b: nameOf(b), what: tx(`lantern.bond.${x.what}`), delta: `${x.delta > 0 ? "+" : ""}${x.delta}` })}
                </span>
              );
            })}
          </div>
        </div>

        {ending ? (
          <EndCard
            ending={ending}
            story={story}
            found={found}
            nameOf={nameOf}
            onAgain={restart}
            onCreate={create}
            onFreePlay={() => {
              if (playDemo(locale)) router.push("/play");
            }}
          />
        ) : scene && current ? (
          <section className="lantern-dialogue" aria-live="polite" onClick={advance} data-story-dialogue>
            <div className="flex gap-3">
              {speaker && speaker !== "narrator" && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={getCharacterArt(ART_INDEX[speaker]).portrait.src} alt="" className="size-14 shrink-0 sm:size-16" />
              )}
              <div className="min-w-0 flex-1">
                {speaker && speaker !== "narrator" && <p className="lantern-name">{speaker === PLAYER ? t("lantern.you") : nameOf(speaker)}</p>}
                <p className={`lantern-line ${speaker === "narrator" ? "lantern-narration" : ""}`}>
                  {typer.shown}
                  {typer.done && !choices.length && <span className="lantern-more" aria-hidden>▼</span>}
                </p>
              </div>
            </div>
            {choices.length > 0 && (
              <div className="mt-3 grid gap-2 md:grid-cols-3" role="group">
                {choices.map((c, i) => (
                  <button
                    key={c.key}
                    type="button"
                    className="lantern-choice px-focus"
                    onClick={(e) => {
                      e.stopPropagation();
                      pick(i);
                    }}
                    autoFocus={i === 0}
                  >
                    <span className="lantern-choice-n" aria-hidden>{i + 1}</span>
                    {tx(c.key)}
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="lantern-dialogue lantern-explore" data-story-explore>
            <p className="lantern-line">{t(story.flags.includes("climax") ? "lantern.objectiveDark" : "lantern.objective")}</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {(["lantern", "wren", "tobi"] as const).map((k) => (
                <span key={k} className="lantern-thread" data-done={progress[k]}>
                  <span aria-hidden className="lantern-pip" />
                  {tx(`lantern.threads.${k}`)}
                </span>
              ))}
            </div>
            {!moved && <p className="mt-2 text-sm text-ink-soft">{t("lantern.hintMove")}<span className="hidden lg:inline"> · {t("lantern.hintKeys")}</span></p>}
          </section>
        )}
      </Content>
    </div>
  );
}

/** One character on the stage, drawn with live pixel frames at its simulated position. */
function StorySprite({ a, hold, talking, reducedMotion, handle }: { a: ActorView; hold: FrameEdit[]; talking: boolean; reducedMotion: boolean; handle: (h: LiveSpriteHandle | null) => void }) {
  const sitting = a.pose === "sit" && !a.walking;
  const size = useStageSize();
  const bounds = actorBounds(undefined,a,size);
  const scale = paperScale(size,a.y);
  return (
    <div className="pointer-events-none absolute" style={{ left: a.x-bounds.halfW, top: a.y-bounds.top, width: bounds.halfW*2, height: bounds.top+bounds.bottom, zIndex: Math.round(a.y) }} data-actor={a.id} data-emotion={a.emotion}>
      <LowPolyAvatar animationRef={handle} look={paperLook(ART_INDEX[a.id as CastId] ?? 0)} facing={a.facing} walking={a.walking} speaking={talking} emotion={a.emotion} reducedMotion={reducedMotion} stage stageScale={scale} sitting={sitting} style={{left:bounds.halfW-PAPER_CANVAS.size*scale/2,top:bounds.top-PAPER_CANVAS.foot*scale}} />
    </div>
  );
}

/** The lantern's light: a warm stepped glow while it burns, a dark room once it's out. */
function LanternLight({ state }: { state: Lantern }) {
  const size = useStageSize();
  if (state === "out")
    return <div className="lantern-dark pointer-events-none absolute inset-0" style={{ zIndex: 400, width: size.width, height: size.height }} aria-hidden />;
  // Rings of light clipped to the room, each an octagon on whole art pixels (no blur, no gradient).
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: 120, width: size.width, height: size.height }} aria-hidden>
      {[60, 42, 28, 16].map((r, i) => (
        <span key={r} className={`lantern-glow lantern-glow-${state}`} style={{ left: 31 - r, top: 150 - r, width: r * 2, height: r * 2, animationDelay: `${i * -150}ms` } as CSSProperties} />
      ))}
    </div>
  );
}

/** A small twinkle over things Mira hasn't looked at yet (no arrows, no instructions). */
function Hotspots({ story }: { story: LanternState }) {
  const seen: Record<string, boolean> = { lantern: story.flags.includes("lantern"), window: story.flags.includes("storm"), "potion-shelf": story.flags.includes("resin"), cushion: story.flags.includes("cushion") };
  return (
    <>
      {OBJECTS.filter((o) => HOTSPOTS.includes(o.id as Target) && !seen[o.id]).map((o) => (
        <span key={o.id} className="lantern-spark absolute" style={{ left: Math.round((o.bounds.x0 + o.bounds.x1) / 2) - 2, top: o.bounds.y0 - 2, zIndex: 300 }} aria-hidden />
      ))}
    </>
  );
}

function EndCard({
  ending,
  story,
  found,
  nameOf,
  onAgain,
  onCreate,
  onFreePlay,
}: {
  ending: EndingId;
  story: LanternState;
  found: EndingId[];
  nameOf: (id: string) => string;
  onAgain: () => void;
  onCreate: () => void;
  onFreePlay: () => void;
}) {
  const { t, tx } = useI18n();
  return (
    <section className="lantern-dialogue" data-story-ending={ending}>
      <p className="font-label text-xs uppercase text-label">{t("lantern.end.label")}</p>
      <h2 className="mt-1 font-head text-xl font-bold text-ink sm:text-2xl">{tx(`lantern.endings.${ending}.title`)}</h2>
      <p className="lantern-line mt-2">{tx(`lantern.endings.${ending}.text`)}</p>
      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p className="font-label text-xs uppercase text-label">{t("lantern.end.bonds")}</p>
          <ul className="mt-2 grid gap-1.5">
            {(Object.keys(START_BONDS) as PairKey[]).map((k) => {
              const [a, b] = k.split("|");
              const now = story.bonds[k].affinity;
              const delta = now - START_BONDS[k].affinity;
              return (
                <li key={k} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-2 text-sm">
                  <span className="truncate font-semibold">{nameOf(a)} · {nameOf(b)}</span>
                  <span className="lantern-bar" aria-hidden>
                    <span style={{ width: `${(now + 100) / 2}%` }} data-up={delta >= 0} />
                  </span>
                  <span className="text-right tabular-nums text-ink-soft">{delta > 0 ? "+" : ""}{delta}</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm text-ink-soft">{t("lantern.end.found", { n: found.length, total: ENDINGS.length })}</p>
        </div>
        <div className="flex flex-col gap-2 md:w-72">
          <PixelButton variant="primary" icon="undo" onClick={onAgain} autoFocus>{t("lantern.end.again")}</PixelButton>
          <PixelButton variant="magic" icon="plus" onClick={onCreate}>{t("lantern.end.create")}</PixelButton>
          <PixelButton variant="calm" icon="play" onClick={onFreePlay}>{t("lantern.end.freePlay")}</PixelButton>
        </div>
      </div>
    </section>
  );
}
