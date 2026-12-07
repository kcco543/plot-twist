/* eslint-disable @typescript-eslint/no-explicit-any -- these tests edit raw stored JSON on purpose */
/**
 * SAVE COMPATIBILITY — old clients must never silently erase data written by
 * newer clients (Story Packs, the Director, new character/scene fields).
 *
 * "New client" data is simulated by writing fields this build does not know
 * straight into a world's stored JSON (exactly what a newer build would store).
 * "Old client" = this build's own code path: open the world, play, sync.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { FakeCloudServer, makeDevice, onDevice } from "./syncHarness";

const UID = "11111111-1111-4111-8111-111111111111";
afterEach(() => vi.unstubAllGlobals());
type Env = Awaited<ReturnType<typeof onDevice>>;

function engine(env: Env, server: FakeCloudServer, device: string) {
  env.account.setCurrentAccount({ id: UID, email: "a@example.com" });
  return new env.engine.SyncEngine(server.open(UID), { device, copyName: (n) => `${n} (copy)` });
}

/** Fields a future build might store, at every nesting level the current normalisers rebuild. */
function addFutureFields(raw: Record<string, any>, env: Env) {
  raw.scenes ??= JSON.parse(JSON.stringify(env.game.migrateSave(raw).scenes));
  raw.pack = { id: "lantern-house", v: 1 }; // top level
  raw.story.director = { preset: "story", night: 2, beats: ["arrival"] }; // inside story
  raw.characters[0].arc = { stage: "thaw", since: 3 }; // inside a character
  raw.scenes.list[0].lighting = { lamps: ["lamp_1"], warm: true }; // inside a scene record
  return raw;
}

function rawWorld(env: Env, id: string): Record<string, any> {
  const w = env.saves.allWorlds().find((x) => x.id === id)!;
  return JSON.parse(window.localStorage.getItem(w.storageKey)!);
}
function writeRaw(env: Env, id: string, data: object) {
  const w = env.saves.allWorlds().find((x) => x.id === id)!;
  window.localStorage.setItem(w.storageKey, JSON.stringify(data));
}

describe("reproduction: an older client strips newer fields", () => {
  it("opening + editing a world keeps fields this build does not know (local only)", async () => {
    const dev = makeDevice("Mac");
    let env = await onDevice(dev);
    env.game.gameActions.addSampleCast("en");
    const id = env.saves.activeWorldId()!;
    writeRaw(env, id, addFutureFields(rawWorld(env, id), env));

    env = await onDevice(dev); // reload: this build reads the newer save
    env.game.gameActions.updateCharacter(env.game.getSave().characters[1].id, { name: "Wren (edited)" });
    const after = rawWorld(env, id);
    expect(after.pack).toEqual({ id: "lantern-house", v: 1 });
    expect(after.story.director).toEqual({ preset: "story", night: 2, beats: ["arrival"] });
    expect(after.characters[0].arc).toEqual({ stage: "thaw", since: 3 });
    expect(after.scenes.list[0].lighting).toEqual({ lamps: ["lamp_1"], warm: true });
    expect(after.characters[1].name).toBe("Wren (edited)");
  });

  it("new device → cloud → old device edits → cloud → new device: nothing lost", async () => {
    const server = new FakeCloudServer();
    const mac = makeDevice("Mac (new build)");
    const phone = makeDevice("iPhone (old build)");

    let env = await onDevice(mac);
    env.game.gameActions.addSampleCast("en");
    const id = env.saves.activeWorldId()!;
    env.saves.setWorldOwner([id], UID);
    writeRaw(env, id, addFutureFields(rawWorld(env, id), env));
    env = await onDevice(mac);
    expect((await engine(env, server, "Mac").sync()).uploaded).toEqual([id]);

    env = await onDevice(phone);
    expect((await engine(env, server, "iPhone").sync()).downloaded).toEqual([id]);
    env.saves.enterWorld(id, "/play");
    env = await onDevice(phone);
    env.game.gameActions.updateCharacter(env.game.getSave().characters[1].id, { name: "Wren (phone)" });
    expect((await engine(env, server, "iPhone").sync()).uploaded).toEqual([id]);

    env = await onDevice(mac);
    const r = await engine(env, server, "Mac").sync();
    expect(r.downloaded).toEqual([id]);
    const back = rawWorld(env, id);
    expect(back.characters[1].name).toBe("Wren (phone)");
    expect(back.story.director).toBeDefined();
    expect(back.characters[0].arc).toBeDefined();
    expect(back.scenes.list[0].lighting).toBeDefined();
    expect(back.pack).toBeDefined();
  });
});

// ---------------------------------------------------------------- pure helpers

import { canWrite, keepUnknown, LEGACY_CHARACTER_KEYS, LEGACY_LINK_KEYS, LEGACY_SCENE_KEYS, LEGACY_SCENES_KEYS, LEGACY_STORY_KEYS, SAVE_SCHEMA, stamp, strippedByOlderBuild, writtenByOlderBuild } from "@/lib/saves/schema";
import { normalizeCharacter } from "@/lib/character/model";
import { normalizeScenes } from "@/lib/explore/scenes";

describe("schema helpers", () => {
  it("keepUnknown keeps new fields, never overrides the normaliser, never touches the prototype", () => {
    const raw = JSON.parse('{"a":1,"b":"bad","extra":{"x":1},"__proto__":{"polluted":true}}');
    const out = keepUnknown(raw, { a: 1 } as Record<string, unknown>, new Set(["a", "b"]));
    expect(out).toEqual({ a: 1, extra: { x: 1 } });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.getPrototypeOf(out)).toBe(Object.prototype);
  });

  it("the legacy key lists match what schema-1 normalisers produce (so detection is exact)", () => {
    const c = normalizeCharacter({ id: "c1", templateId: "t", boundaries: [], gender: "female", name: "A" });
    for (const k of Object.keys(c)) expect(LEGACY_CHARACTER_KEYS.has(k)).toBe(true);
    const sc = normalizeScenes({ v: 1, active: "s1", list: [{ id: "s1", placeholder: true }, { id: "s2" }], links: [{ id: "l", from: "s1", to: "s2", fromExit: "d", requires: { open: true } }], where: {} }, { description: "", type: "interior" });
    for (const k of Object.keys(sc)) expect(LEGACY_SCENES_KEYS.has(k)).toBe(true);
    for (const k of Object.keys(sc.list[0])) expect(LEGACY_SCENE_KEYS.has(k)).toBe(true);
    for (const k of Object.keys(sc.links[0])) expect(LEGACY_LINK_KEYS.has(k)).toBe(true);
    expect(LEGACY_STORY_KEYS.size).toBe(12);
  });

  it("stamps never lower a newer build's lock; unstamped and locked saves are told apart", () => {
    expect(canWrite(null)).toBe(true);
    expect(canWrite({ updatedAt: 1 })).toBe(true); // every save made before stamping
    expect(canWrite({ schema: { v: 9, minWriter: SAVE_SCHEMA, at: 1 } })).toBe(true);
    expect(canWrite({ schema: { v: 9, minWriter: SAVE_SCHEMA + 1, at: 1 } })).toBe(false);
    const s = stamp({ updatedAt: 50 }, { schema: { v: 7, minWriter: 2, at: 10 } });
    expect(s.schema).toEqual({ v: 7, minWriter: 2, at: 50 });
    expect(stamp({ updatedAt: 5 }, null).schema).toEqual({ v: SAVE_SCHEMA, minWriter: 1, at: 5 });
    expect(writtenByOlderBuild({ updatedAt: 60, schema: { v: 2, minWriter: 1, at: 50 } })).toBe(true);
    expect(writtenByOlderBuild({ updatedAt: 50, schema: { v: 2, minWriter: 1, at: 50 } })).toBe(false);
  });

  it("strippedByOlderBuild: flags only the legacy strip pattern", () => {
    const mine = { updatedAt: 5, schema: { v: 2, minWriter: 1, at: 5 }, story: { turn: 1, director: {} }, characters: [{ id: "a", arc: 1 }, { id: "b", arc: 2 }], scenes: { list: [{ id: "s", lighting: 1 }], links: [] } };
    const legacy = { updatedAt: 9, schema: { v: 2, minWriter: 1, at: 5 }, story: { turn: 2 }, characters: [{ id: "a" }], scenes: { list: [{ id: "s" }], links: [] } };
    expect(strippedByOlderBuild(mine, legacy).sort()).toEqual(["characters[a].arc", "scenes[s].lighting", "story.director"]);
    // Same data written by a stamping build (it chose to remove them): not a loss.
    expect(strippedByOlderBuild(mine, { ...legacy, updatedAt: 9, schema: { v: 2, minWriter: 1, at: 9 } })).toEqual([]);
    // Character b deleted elsewhere is a normal edit; known fields never count.
    expect(strippedByOlderBuild({ ...mine, story: { turn: 1, relations: {} } }, { ...legacy, characters: [{ id: "a", arc: 1 }], scenes: mine.scenes })).toEqual([]);
  });
});

// ---------------------------------------------------------------- saves on one device

/** What a build released before schema 2 stores after any edit (drops unknown nested fields, keeps top level, no stamp refresh). */
function legacyWrite(raw: Record<string, any>, now: number): Record<string, any> {
  const pick = (o: Record<string, unknown>, keys: ReadonlySet<string>) => Object.fromEntries(Object.entries(o).filter(([k]) => keys.has(k)));
  return {
    ...raw,
    updatedAt: now,
    story: pick(raw.story, LEGACY_STORY_KEYS),
    characters: raw.characters.map((c: Record<string, unknown>) => pick(c, LEGACY_CHARACTER_KEYS)),
    scenes: raw.scenes && { ...pick(raw.scenes, LEGACY_SCENES_KEYS), list: raw.scenes.list.map((s: Record<string, unknown>) => pick(s, LEGACY_SCENE_KEYS)), links: raw.scenes.links.map((l: Record<string, unknown>) => pick(l, LEGACY_LINK_KEYS)) },
  };
}

describe("old saves, new saves, existing custom worlds", () => {
  it("an old unstamped save loads, is not changed by loading, and gets a stamp on its first edit only", async () => {
    const dev = makeDevice("Mac");
    let env = await onDevice(dev);
    env.game.gameActions.addSampleCast("en");
    const id = env.saves.activeWorldId()!;
    const old = rawWorld(env, id);
    delete old.schema; // as saved by v0.5
    writeRaw(env, id, old);
    const text = JSON.stringify(old);

    env = await onDevice(dev);
    expect(env.game.getSave().characters).toHaveLength(3);
    const w = env.saves.allWorlds().find((x) => x.id === id)!;
    expect(window.localStorage.getItem(w.storageKey)).toBe(text); // reading writes nothing

    env.game.gameActions.updateCharacter(env.game.getSave().characters[0].id, { name: "Mira 2" });
    const after = rawWorld(env, id);
    expect(after.schema).toEqual({ v: SAVE_SCHEMA, minWriter: 1, at: after.updatedAt });
    // Loading again is idempotent: normalising a normalised save changes nothing.
    expect(env.game.migrateSave(env.game.migrateSave(after))).toEqual(env.game.migrateSave(after));
  });

  it("an existing custom world keeps every field when edited: only the edit, updatedAt and the stamp change", async () => {
    const dev = makeDevice("Mac");
    let env = await onDevice(dev);
    env.game.gameActions.addSampleCast("en");
    const id = env.saves.activeWorldId()!;
    const s = env.game.getSave();
    env.game.gameActions.setStory({ ...s.story, turn: 4, relations: { x: { trust: 3 } } } as never);
    env.game.gameActions.updateEnvironment({ description: "a lighthouse", mapId: "map_1" });
    env = await onDevice(dev);
    const before = rawWorld(env, id);
    env.game.gameActions.updateCharacter(before.characters[2].id, { fears: "the dark" });
    const after = rawWorld(env, id);
    const strip = (o: Record<string, any>) => ({ ...o, updatedAt: 0, schema: 0, characters: o.characters.map((c: Record<string, any>) => ({ ...c, updatedAt: 0, fears: "" })) });
    // Compared with the save as loaded (loading only ADDS derived data such as the first scene).
    expect(strip(after)).toEqual(strip(JSON.parse(JSON.stringify(env.game.migrateSave(before)))));
    for (const k of Object.keys(before)) expect(after).toHaveProperty(k);
    expect(after.characters[2].fears).toBe("the dark");
  });

  it("a world locked by a newer build opens read-only: edits are refused and storage stays byte-identical", async () => {
    const dev = makeDevice("Mac");
    let env = await onDevice(dev);
    env.game.gameActions.addSampleCast("en");
    const id = env.saves.activeWorldId()!;
    const raw = rawWorld(env, id);
    raw.schema = { v: SAVE_SCHEMA + 1, minWriter: SAVE_SCHEMA + 1, at: raw.updatedAt };
    raw.story.director = { preset: "story" };
    writeRaw(env, id, raw);
    const text = JSON.stringify(raw);
    env = await onDevice(dev);
    env.game.gameActions.updateCharacter(env.game.getSave().characters[0].id, { name: "nope" });
    env.game.gameActions.deleteCharacter(env.game.getSave().characters[1].id);
    const w = env.saves.allWorlds().find((x) => x.id === id)!;
    expect(window.localStorage.getItem(w.storageKey)).toBe(text);
    expect(env.game.getSave().characters).toHaveLength(3); // memory shows what is saved
  });

  it("a stale tab (old data in memory) can't overwrite a newer build's write made meanwhile in another tab", async () => {
    const dev = makeDevice("Mac");
    let env = await onDevice(dev);
    env.game.gameActions.addSampleCast("en");
    const id = env.saves.activeWorldId()!;
    env = await onDevice(dev);
    env.game.getSave(); // this tab has the world in memory
    // Another tab, on a newer build, writes and locks it (no storage event reaches this tab in time).
    const raw = rawWorld(env, id);
    raw.schema = { v: SAVE_SCHEMA + 1, minWriter: SAVE_SCHEMA + 1, at: raw.updatedAt };
    writeRaw(env, id, raw);
    env.game.gameActions.updateCharacter(env.game.getSave().characters[0].id, { name: "stale" });
    expect(rawWorld(env, id)).toEqual(raw);
  });

  it("duplicating a world copies newer fields too", async () => {
    const dev = makeDevice("Mac");
    const env = await onDevice(dev);
    env.game.gameActions.addSampleCast("en");
    const id = env.saves.activeWorldId()!;
    writeRaw(env, id, addFutureFields(rawWorld(env, id), env));
    const copy = await env.saves.duplicateWorld(id, "Copy");
    const data = rawWorld(env, copy.id);
    expect(data.story.director).toBeDefined();
    expect(data.scenes.list[0].lighting).toBeDefined();
    expect(data.characters.find((c: { arc?: unknown }) => c.arc)).toBeDefined();
  });

  it("index entries keep fields a newer build adds to them", async () => {
    const dev = makeDevice("Mac");
    let env = await onDevice(dev);
    env.game.gameActions.addSampleCast("en");
    const idx = JSON.parse(window.localStorage.getItem("plot-twist:worlds:v2")!);
    idx.worlds[0].pack = "lantern-house";
    window.localStorage.setItem("plot-twist:worlds:v2", JSON.stringify(idx));
    env = await onDevice(dev);
    env.saves.renameWorld(idx.worlds[0].id, "Renamed");
    const back = JSON.parse(window.localStorage.getItem("plot-twist:worlds:v2")!);
    expect(back.worlds[0].pack).toBe("lantern-house");
    expect(back.worlds[0].name).toBe("Renamed");
  });
});

// ---------------------------------------------------------------- mixed builds + cloud

describe("mixed builds over cloud sync", () => {
  async function setup() {
    const server = new FakeCloudServer();
    const mac = makeDevice("Mac (this build)");
    const phone = makeDevice("iPhone (v0.5, before stamping)");
    let env = await onDevice(mac);
    engine(env, server, "Mac"); // signed in
    env.game.gameActions.addSampleCast("en");
    const id = env.saves.activeWorldId()!;
    env.saves.setWorldOwner([id], UID);
    env.game.gameActions.updateCharacter(env.game.getSave().characters[0].id, { name: "Mira" }); // stamped by this build
    writeRaw(env, id, addFutureFields(rawWorld(env, id), env));
    env = await onDevice(mac);
    env.game.gameActions.updateCharacter(env.game.getSave().characters[0].id, { name: "Mira!" }); // restamp
    await engine(env, server, "Mac").sync();
    env = await onDevice(phone);
    await engine(env, server, "iPhone").sync();
    return { server, mac, phone, id };
  }

  it("an edit by a build released before this fix becomes a conflict, never a silent loss; Keep both keeps both", async () => {
    const { server, mac, phone, id } = await setup();
    // Phone on the old build: plays, which drops the nested fields, and uploads.
    let env = await onDevice(phone);
    const stripped = legacyWrite(rawWorld(env, id), Date.now() + 1000);
    stripped.characters[1].name = "Wren (old phone)";
    writeRaw(env, id, stripped);
    expect((await engine(env, server, "iPhone").sync()).uploaded).toEqual([id]);

    env = await onDevice(mac);
    const before = rawWorld(env, id);
    const sync = engine(env, server, "Mac");
    const r = await sync.sync();
    expect(r.downloaded).toEqual([]);
    expect(r.conflicts).toEqual([id]);
    expect(rawWorld(env, id)).toEqual(before); // nothing overwritten here
    expect(server.worlds.get(`${UID}/${id}`)!.bundle!.data).toMatchObject({ characters: expect.arrayContaining([expect.objectContaining({ name: "Wren (old phone)" })]) });

    await sync.resolve(id, "keep-both");
    const worlds = env.saves.allWorlds();
    expect(worlds).toHaveLength(2);
    const mine = rawWorld(env, id);
    expect(mine.story.director).toBeDefined(); // the full version is kept…
    const copy = rawWorld(env, worlds.find((w) => w.id !== id)!.id);
    expect(copy.characters.some((c: { name: string }) => c.name === "Wren (old phone)")).toBe(true); // …and so is the phone's edit
  });

  it("top-level data survives even builds released before this fix (the rule for new data until they are gone)", async () => {
    const { server, mac, phone, id } = await setup();
    let env = await onDevice(phone);
    const edited = legacyWrite(rawWorld(env, id), Date.now() + 1000);
    // This world's nested fields are gone, but `pack` (top level) is kept by v0.5's migrateSave spread.
    expect(edited.pack).toEqual({ id: "lantern-house", v: 1 });
    writeRaw(env, id, edited);
    await engine(env, server, "iPhone").sync();
    env = await onDevice(mac);
    await engine(env, server, "Mac").sync();
    expect(server.worlds.get(`${UID}/${id}`)!.bundle!.data).toMatchObject({ pack: { id: "lantern-house", v: 1 } });
  });

  it("edits by this build on both sides keep syncing normally (no false conflicts)", async () => {
    const { server, mac, phone, id } = await setup();
    let env = await onDevice(phone);
    env.saves.enterWorld(id, "/play");
    env = await onDevice(phone);
    env.game.gameActions.deleteCharacter(env.game.getSave().characters[2].id); // deleting is a normal edit
    expect((await engine(env, server, "iPhone").sync()).uploaded).toEqual([id]);
    env = await onDevice(mac);
    const r = await engine(env, server, "Mac").sync();
    expect(r.conflicts).toEqual([]);
    expect(r.downloaded).toEqual([id]);
    const back = rawWorld(env, id);
    expect(back.characters).toHaveLength(2);
    expect(back.story.director).toBeDefined();
    expect(back.characters[0].arc).toBeDefined();
  });

  it("a world locked by a newer build still syncs down to an older device, which leaves it untouched", async () => {
    const server = new FakeCloudServer();
    const mac = makeDevice("Mac (newer)");
    const phone = makeDevice("iPhone (this build)");
    let env = await onDevice(mac);
    env.game.gameActions.addSampleCast("en");
    const id = env.saves.activeWorldId()!;
    env.saves.setWorldOwner([id], UID);
    const raw = rawWorld(env, id);
    raw.schema = { v: SAVE_SCHEMA + 1, minWriter: SAVE_SCHEMA + 1, at: raw.updatedAt };
    writeRaw(env, id, raw);
    env = await onDevice(mac);
    await engine(env, server, "Mac").sync();
    env = await onDevice(phone);
    await engine(env, server, "iPhone").sync();
    env.saves.enterWorld(id, "/play");
    env = await onDevice(phone);
    env.game.gameActions.updateCharacter(env.game.getSave().characters[0].id, { name: "nope" });
    const r = await engine(env, server, "iPhone").sync();
    expect(r.uploaded).toEqual([]);
    expect(server.worlds.get(`${UID}/${id}`)!.row.revision).toBe(1);
  });
});
