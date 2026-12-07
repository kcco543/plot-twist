/**
 * SAVE SCHEMA — forward compatibility between builds (pure, unit-tested).
 * --------------------------------------------------------------------------
 * Several builds of the game can touch the same world: a phone that hasn't
 * updated, a tab left open for a week, a cached install. Three rules keep an
 * older build from silently erasing what a newer one stored:
 *
 * 1. PRESERVE. Every normaliser keeps the fields it doesn't know
 *    (`keepUnknown`), at every level it rebuilds: the save, the story, each
 *    character, each scene and link, each index entry. An older build of
 *    THIS version onward carries newer data through untouched.
 *
 * 2. STAMP + GUARD. Each write stamps `schema: { v, minWriter, at }`. A newer
 *    build that stores something older builds must not edit raises
 *    `minWriter`; a build below it opens the world read-only (`canWrite`).
 *
 * 3. DETECT. Builds released before this file existed strip unknown fields
 *    inside the story, characters and scenes, and don't stamp. Their writes
 *    are recognisable (`updatedAt` newer than the stamp), and a sync download
 *    that would lose fields this way becomes a conflict for the player to
 *    settle (`strippedByOlderBuild`), never a silent overwrite.
 *
 * Releases before rule 1 shipped keep unknown TOP-LEVEL fields of the save
 * (migrateSave spreads them), so new data should live at the top level of
 * SaveData until every client has this build.
 */

/** This build's save schema. 1 = every build before stamping existed. */
export const SAVE_SCHEMA = 2;

export type SchemaStamp = {
  /** Highest save schema that has written the world. */
  v: number;
  /** Builds below this schema must not write the world (they open it read-only). */
  minWriter: number;
  /** `updatedAt` of the save when it was stamped (older builds change updatedAt without re-stamping). */
  at: number;
};

const BLOCKED = new Set(["__proto__", "constructor", "prototype"]);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/**
 * Copy onto `out` every field of `raw` that the normaliser doesn't handle
 * (not in `known`) and didn't produce itself. Known fields keep the
 * normaliser's decision (it may drop an invalid value on purpose).
 */
export function keepUnknown<T extends object>(raw: unknown, out: T, known: ReadonlySet<string>): T {
  if (!isObj(raw)) return out;
  const o = out as Record<string, unknown>;
  for (const k of Object.keys(raw)) {
    if (known.has(k) || BLOCKED.has(k) || Object.prototype.hasOwnProperty.call(o, k)) continue;
    o[k] = raw[k];
  }
  return out;
}

// What builds released before this file kept, level by level (everything else they dropped).
export const LEGACY_STORY_KEYS: ReadonlySet<string> = new Set(["turn", "characters", "bonds", "events", "relations", "decisions", "player", "gifts", "talk", "relationLog", "progress", "agency"]);
export const LEGACY_SCENES_KEYS: ReadonlySet<string> = new Set(["v", "active", "list", "links", "where"]);
export const LEGACY_SCENE_KEYS: ReadonlySet<string> = new Set(["id", "name", "description", "envType", "mapId", "placeholder", "createdAt", "updatedAt", "objects", "spots", "markers"]);
export const LEGACY_LINK_KEYS: ReadonlySet<string> = new Set(["id", "from", "fromExit", "to", "toEntrance", "kind", "twoWay", "requires", "createdAt"]);
export const LEGACY_CHARACTER_KEYS: ReadonlySet<string> = new Set([
  // createBlankCharacter + CHARACTER_TEXT_FIELDS + optional fields, as of schema 1.
  "id", "portrait", "art", "traits", "lockedFields", "resolvedConflicts", "behavior", "createdAt", "updatedAt", "templateId", "boundaries", "gender", "portraits",
  "name", "age", "identity", "appearance", "personality", "background", "goals", "fears", "values", "rules", "habits", "speakingStyle", "relationships", "canon",
]);

export function readStamp(raw: unknown): SchemaStamp | null {
  const s = isObj(raw) ? raw.schema : null;
  if (!isObj(s) || typeof s.v !== "number" || typeof s.at !== "number") return null;
  return { v: s.v, minWriter: typeof s.minWriter === "number" ? s.minWriter : 1, at: s.at };
}

/** May this build write the world? (False = a newer build requires a newer game to edit it.) */
export function canWrite(raw: unknown, schema = SAVE_SCHEMA): boolean {
  const s = readStamp(raw);
  return !s || s.minWriter <= schema;
}

/** Stamp a save this build is about to write. Never lowers a newer build's `minWriter` or `v`. */
export function stamp<T extends object>(next: T, previous: unknown, now = Date.now()): T & { schema: SchemaStamp } {
  const prev = readStamp(previous) ?? readStamp(next);
  const updatedAt = (next as { updatedAt?: unknown }).updatedAt;
  const at = typeof updatedAt === "number" ? updatedAt : now;
  const v = Math.max(SAVE_SCHEMA, prev?.v ?? 0);
  const minWriter = Math.max(1, prev?.minWriter ?? 1);
  return { ...next, schema: { v, minWriter, at } satisfies SchemaStamp };
}

/** True when a build that doesn't stamp (released before schema 2) wrote the save after the last stamp. */
export function writtenByOlderBuild(raw: unknown): boolean {
  if (!isObj(raw)) return false;
  const s = readStamp(raw);
  const updatedAt = typeof raw.updatedAt === "number" ? raw.updatedAt : null;
  return !!s && updatedAt !== null && updatedAt > s.at;
}

const extraKeys = (o: unknown, known: ReadonlySet<string>) => (isObj(o) ? Object.keys(o).filter((k) => !known.has(k) && !BLOCKED.has(k)) : []);
const byId = (list: unknown) => new Map((Array.isArray(list) ? list : []).filter((x): x is Record<string, unknown> => isObj(x) && typeof x.id === "string").map((x) => [x.id as string, x]));

/**
 * Fields `mine` has that `incoming` lost the way builds before schema 2 lose
 * them (unknown keys inside story, characters, scenes and links). Only
 * entities present in both count: a character deleted on the other device is
 * a normal edit, not a loss. Empty when `incoming` wasn't written by such a build.
 */
export function strippedByOlderBuild(mine: unknown, incoming: unknown): string[] {
  if (!isObj(mine) || !isObj(incoming)) return [];
  if (!writtenByOlderBuild(incoming) && readStamp(incoming)) return [];
  const lost: string[] = [];
  const check = (path: string, a: unknown, b: unknown, known: ReadonlySet<string>) => {
    if (!isObj(b)) return;
    for (const k of extraKeys(a, known)) if (!(k in b)) lost.push(`${path}.${k}`);
  };
  check("story", mine.story, incoming.story, LEGACY_STORY_KEYS);
  const theirs = byId(incoming.characters);
  for (const [id, c] of byId(mine.characters)) check(`characters[${id}]`, c, theirs.get(id), LEGACY_CHARACTER_KEYS);
  const ms = isObj(mine.scenes) ? mine.scenes : null;
  const is = isObj(incoming.scenes) ? incoming.scenes : null;
  if (ms && is) {
    check("scenes", ms, is, LEGACY_SCENES_KEYS);
    const scenes = byId(is.list);
    for (const [id, s] of byId(ms.list)) check(`scenes[${id}]`, s, scenes.get(id), LEGACY_SCENE_KEYS);
    const links = byId(is.links);
    for (const [id, l] of byId(ms.links)) check(`links[${id}]`, l, links.get(id), LEGACY_LINK_KEYS);
  }
  return lost;
}
