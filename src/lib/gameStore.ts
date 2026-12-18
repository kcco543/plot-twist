"use client";

import { createActiveWorldStore, eraseAllWorlds } from "./saves/worldSaves";
import { canWrite, keepUnknown, LEGACY_STORY_KEYS, stamp } from "./saves/schema";
import { libraryActions } from "./library/characterLibrary";
import { characterFromTemplate, forgetCharacterInStory, type CharacterTemplate } from "./library/templates";
import { makeId } from "./id";
import { emptyAgency } from "./autonomy/types";
import { isFrequency, type Frequency } from "./autonomy/frequency";
import { createBlankCharacter, normalizeCharacter } from "./character/model";
import { emptyStory, neutralState, withMemoryNote } from "./story/engine";
import { sanitizeUiTheme, type WorldUiTheme } from "./theme/themes";
import type { CharacterPortraits } from "./portraits/model";
import { withEmotion, type Emotion } from "./emotion/emotions";
import { normalizeScenes, syncActive, type WorldScenes } from "./explore/scenes";
import type { Character, CharacterArt, EnvironmentDraft, SaveData, SpriteAsset, StoryLine, StoryState, WorldId } from "./types";

/**
 * Each world save keeps its own copy of this data (see src/lib/saves/). The
 * single v0.1–v0.4 save is migrated into the first world, and older data
 * inside a world is still upgraded on load without losing anything.
 */

export const emptySave: SaveData = {
  version: 1,
  worldId: null,
  characters: [],
  environment: { description: "", type: "interior" },
  log: [],
  story: emptyStory(),
  sprites: [],
  updatedAt: null,
};


function normalizeStory(raw: unknown): StoryState {
  const r = (raw ?? {}) as Partial<StoryState>;
  // Fields from a newer build are kept as they are (see saves/schema.ts).
  return keepUnknown(raw, {
    turn: typeof r.turn === "number" ? r.turn : 0,
    characters: r.characters && typeof r.characters === "object" ? r.characters : {},
    bonds: r.bonds && typeof r.bonds === "object" ? r.bonds : {},
    events: Array.isArray(r.events) ? r.events : [],
    // Behavior engine state (relationships, recent decisions) must survive a reload too.
    ...(r.relations && typeof r.relations === "object" ? { relations: r.relations } : {}),
    ...(Array.isArray(r.decisions) ? { decisions: r.decisions } : {}),
    // The visitor's bonds (photos, gifts) and this world's gift instances.
    ...(r.player && typeof r.player === "object" ? { player: r.player } : {}),
    ...(r.gifts && typeof r.gifts === "object" ? { gifts: r.gifts } : {}),
    // Conversation history, relationship shifts and relationship development (stages, milestones,
    // impressions, refusals) must survive a reload too; older saves simply don't have them yet.
    ...(r.talk && typeof r.talk === "object" ? { talk: r.talk } : {}),
    ...(r.relationLog && typeof r.relationLog === "object" ? { relationLog: r.relationLog } : {}),
    ...(r.progress && typeof r.progress === "object" ? { progress: r.progress } : {}),
    // Character autonomy: intents, stated goals, conversation boundaries, saved positions.
    ...(r.agency && typeof r.agency === "object" && Array.isArray(r.agency.intents) ? { agency: { ...emptyAgency(), ...r.agency } } : {}),
  } as StoryState, LEGACY_STORY_KEYS);
}

export function migrateSave(raw: unknown): SaveData {
  const r = (raw ?? {}) as Partial<SaveData>;
  return {
    ...emptySave,
    ...r,
    version: 1,
    environment: { ...emptySave.environment, ...(r.environment ?? {}) },
    characters: Array.isArray(r.characters) ? r.characters.map(normalizeCharacter).map(backfillSampleBoundaries) : [],
    log: Array.isArray(r.log) ? r.log : [],
    story: normalizeStory(r.story),
    sprites: Array.isArray(r.sprites) ? r.sprites.filter((s) => s && typeof s.sprite === "string") : [],
    // Versioned, validated: an unknown or mismatched theme falls back to the world type's default (never reset to nothing).
    uiTheme: sanitizeUiTheme(r.uiTheme, (r.worldId as WorldId | null) ?? null) ?? undefined,
    // Connected scenes: validated, and older saves get one scene made from their environment (nothing is lost).
    scenes: normalizeScenes(r.scenes, { ...emptySave.environment, ...(r.environment ?? {}) }),
    // Observation frequency: only a known value survives (anything else = the default, Medium).
    observation: isFrequency(r.observation?.frequency) ? { frequency: r.observation.frequency } : undefined,
  };
}

/** Only ever the ACTIVE world: there is no list of every world's characters in memory. */
const store = createActiveWorldStore<SaveData>(emptySave, migrateSave, {
  // A world a newer build locked for newer builds only is never written here; every write is stamped.
  prepareWrite: (next, stored) => (canWrite(stored) ? stamp(next, stored) : null),
});

export const useSave = store.useStore;
export const getSave = store.get;

const touch = (fn: (s: SaveData) => SaveData) => store.set((s) => ({ ...fn(s), updatedAt: Date.now() }));

import { backfillSampleBoundaries, sampleCharacter } from "./mind/scenarios";
export { CHARACTER_TEXT_FIELDS, createBlankCharacter } from "./character/model";

export const gameActions = {
  selectWorld(worldId: WorldId) {
    // A different world type starts from that type's own default skin.
    touch((s) => ({ ...s, worldId, uiTheme: s.uiTheme?.baseTheme === worldId ? s.uiTheme : undefined }));
  },
  /** Save this world's UI skin (World Builder → Look & feel). Only changes the UI: maps and art are untouched. */
  setUiTheme(theme: WorldUiTheme | null) {
    touch((s) => ({ ...s, uiTheme: theme ? (sanitizeUiTheme({ ...theme, updatedAt: Date.now() }, s.worldId) ?? undefined) : undefined }));
  },
  addCharacter(): Character {
    // Give each new character the first placeholder portrait nobody is using yet.
    const used = new Set(store.get().characters.map((ch) => ch.portrait));
    let portrait = 0;
    while (used.has(portrait) && portrait < used.size) portrait++;
    const c = createBlankCharacter(portrait);
    touch((s) => ({ ...s, characters: [...s.characters, c] }));
    return c;
  },
  updateCharacter(id: string, patch: Partial<Omit<Character, "id">>) {
    touch((s) => ({
      ...s,
      characters: s.characters.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: Date.now() } : c)),
    }));
  },
  /** Add the sample cast (Mira, Wren, Tobi: very different personalities, a friendship and a rivalry) for trying conversations. */
  addSampleCast(locale: "en" | "zh-CN") {
    touch((s) => {
      const have = new Set(s.characters.map((c) => c.id));
      const add = (["mira", "wren", "tobi"] as const).map((id) => sampleCharacter(id, locale)).filter((c) => !have.has(c.id));
      return { ...s, worldId: s.worldId ?? "otherworld", characters: [...s.characters, ...add] };
    });
  },
  deleteCharacter(id: string) {
    touch((s) => ({ ...s, characters: s.characters.filter((c) => c.id !== id) }));
  },
  updateEnvironment(patch: Partial<EnvironmentDraft>) {
    // The active scene mirrors the environment (World Builder changes the map of the scene being played).
    touch((s) => {
      const environment = { ...s.environment, ...patch };
      return { ...s, environment, scenes: s.scenes ? syncActive(s.scenes, environment) : s.scenes };
    });
  },
  /** Replace this world's scenes (and, when travelling, the environment shown) in one save. */
  setScenes(scenes: WorldScenes, environment?: EnvironmentDraft) {
    touch((s) => ({ ...s, scenes, ...(environment ? { environment } : {}) }));
  },
  /** Scenes + story in one write (travelling also moves saved positions in the story's agency state). */
  setScenesAndStory(scenes: WorldScenes, story: StoryState, environment?: EnvironmentDraft) {
    touch((s) => ({ ...s, scenes, story, ...(environment ? { environment } : {}) }));
  },
  /** This world's autonomous interaction frequency (observation setting). */
  setObservationFrequency(frequency: Frequency) {
    if (!isFrequency(frequency)) return;
    touch((s) => ({ ...s, observation: { ...(s.observation ?? {}), frequency } }));
  },
  appendLog(line: StoryLine) {
    gameActions.appendLines([line]);
  },
  appendLines(lines: StoryLine[]) {
    if (lines.length === 0) return;
    touch((s) => ({ ...s, log: [...s.log, ...lines.map((line) => ({ ...line, id: makeId("log"), at: Date.now() }))].slice(-200) }));
  },
  clearLog() {
    touch((s) => ({ ...s, log: [] }));
  },
  /** Story state is only ever replaced by the engine's result (game rules), never by AI output. */
  setStory(story: StoryState) {
    touch((s) => ({ ...s, story }));
  },
  setMemoryNote(actorId: string, memoryId: string, note: string) {
    touch((s) => ({ ...s, story: withMemoryNote(s.story, actorId, memoryId, note) }));
  },
  /** Set a character's current emotion (test panel, or later an AI event via the stage action check). Personality is untouched. */
  setEmotion(characterId: string, emotion: Emotion, level: number, at = Date.now()) {
    touch((s) => ({
      ...s,
      story: { ...s.story, characters: { ...s.story.characters, [characterId]: withEmotion(s.story.characters[characterId] ?? neutralState(), emotion, level, at) } },
    }));
  },
  resetStory() {
    touch((s) => ({ ...s, story: emptyStory(), log: [] }));
  },
  /** Save a sprite to the library and (optionally) give it to a character. */
  saveSprite(art: Omit<CharacterArt, "assetId">, name: string, characterId?: string): SpriteAsset {
    const asset: SpriteAsset = { ...art, assetId: makeId("sprite"), name, createdAt: Date.now() };
    touch((s) => ({
      ...s,
      sprites: [asset, ...s.sprites].slice(0, 40),
      characters: characterId ? s.characters.map((c) => (c.id === characterId ? { ...c, art: pick(asset), updatedAt: Date.now() } : c)) : s.characters,
    }));
    return asset;
  },
  /**
   * Save a character's portrait stack (versions + avatar crop) in THIS world
   * only. null removes the custom portrait (the sprite / placeholder shows again).
   */
  setPortraits(characterId: string, portraits: CharacterPortraits | null) {
    touch((s) => ({
      ...s,
      characters: s.characters.map((c) => {
        if (c.id !== characterId) return c;
        const { portraits: _old, ...rest } = c;
        void _old;
        return { ...rest, ...(portraits ? { portraits } : {}), updatedAt: Date.now() };
      }),
    }));
  },
  applySprite(characterId: string, asset: SpriteAsset | null) {
    gameActions.updateCharacter(characterId, { art: asset ? pick(asset) : null });
  },
  deleteSprite(assetId: string) {
    // Characters already wearing it keep their copy.
    touch((s) => ({ ...s, sprites: s.sprites.filter((a) => a.assetId !== assetId) }));
  },
  /** Every world save and the Character Library (Settings → Erase all data). */
  eraseAll() {
    eraseAllWorlds();
    libraryActions.eraseAll();
  },
  /** Add a Character Library original to THIS world as its own independent copy. */
  addFromLibrary(template: CharacterTemplate): Character {
    const c = characterFromTemplate(template, makeId("char"), Date.now());
    touch((s) => ({ ...s, characters: [...s.characters, c] }));
    return c;
  },
  /** Link a world-made character to the library original just saved from it. */
  linkToTemplate(characterId: string, templateId: string) {
    touch((s) => ({ ...s, characters: s.characters.map((c) => (c.id === characterId && !c.templateId ? { ...c, templateId } : c)) }));
  },
  /**
   * Remove a character from this world only (the library original and other
   * worlds are untouched). Their own state and pair records go; the story log
   * and other characters' memories of them stay.
   */
  removeFromWorld(id: string) {
    touch((s) => ({ ...s, characters: s.characters.filter((c) => c.id !== id), story: forgetCharacterInStory(s.story, id) }));
  },
};

const pick = (a: SpriteAsset): CharacterArt => ({ assetId: a.assetId, sprite: a.sprite, portrait: a.portrait, source: a.source, ...(a.avatar ? { avatar: a.avatar } : {}), ...(a.licensedPreset ? { licensedPreset: a.licensedPreset } : {}) });

/** Where "Continue" should take the player, based on what is filled in. */
export function nextStepFor(save: SaveData): "/worlds" | "/studio" | "/builder" | "/play" {
  if (!save.worldId) return "/worlds";
  if (save.characters.length === 0) return "/studio";
  return "/play";
}
