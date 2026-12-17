"use client";

import { useId, useState } from "react";
import { Field } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { TabPanel, Tabs } from "@/components/ui/Tabs";
import { AnalysisPanel } from "./AnalysisPanel";
import { BoundaryEditor } from "./BoundaryEditor";
import { GenderFields } from "./GenderFields";
import { PersonalitySliders } from "./PersonalitySliders";
import { PortraitSlot } from "./PortraitSlot";
import { SpriteStudio } from "./SpriteStudio";
import { openConflicts } from "@/lib/character/traits";
import { useI18n } from "@/i18n";
import type { Character, CharacterTextField } from "@/lib/types";

type FieldDef = { key: CharacterTextField; multiline?: boolean; max: number };

/**
 * Every written field, grouped by the four studio tabs. "more" fields sit
 * behind a "More details" fold (progressive disclosure): nothing is removed,
 * it is just not all shown at once.
 */
const GROUPS: Record<"identity" | "appearance" | "personality" | "story", { main: FieldDef[]; more: FieldDef[] }> = {
  identity: { main: [{ key: "name", max: 40 }, { key: "age", max: 20 }], more: [{ key: "identity", max: 80 }] },
  appearance: { main: [{ key: "appearance", multiline: true, max: 400 }], more: [] },
  personality: {
    main: [{ key: "personality", multiline: true, max: 400 }],
    more: [
      { key: "values", multiline: true, max: 400 },
      { key: "habits", multiline: true, max: 400 },
      { key: "speakingStyle", multiline: true, max: 300 },
    ],
  },
  story: {
    main: [
      { key: "background", multiline: true, max: 600 },
      { key: "goals", multiline: true, max: 400 },
      { key: "relationships", multiline: true, max: 600 },
    ],
    more: [
      { key: "fears", multiline: true, max: 400 },
      { key: "rules", multiline: true, max: 600 },
      { key: "canon", multiline: true, max: 600 },
    ],
  },
};

const TAB_OF: Record<string, StudioTab> = { identity: "profile", appearance: "look", personality: "sliders", story: "story" };

/** Tab ids. "profile" is the Identity tab (kept so older links still land there). */
export type StudioTab = "profile" | "look" | "sliders" | "story";

/**
 * Character Studio editor in four tabs: Identity, Appearance, Personality,
 * Story & relationships. Written fields and sliders are saved separately;
 * nothing here rewrites what the player typed.
 */
export function CharacterEditor({
  character,
  onChange,
  tab,
  onTab,
  library = false,
}: {
  character: Character;
  onChange: (patch: Partial<Character>) => void;
  tab: StudioTab;
  onTab: (t: StudioTab) => void;
  /**
   * Editing a Character Library original: written profile and sliders only.
   * Behavior analysis, sprites and written relationships belong to a world's
   * version, so those tabs and the relationships field are hidden.
   */
  library?: boolean;
}) {
  const { t, tx } = useI18n();
  const base = useId();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const setTab = onTab;
  const conflicts = openConflicts(character).length;

  const toggleLock = (key: CharacterTextField) =>
    onChange({ lockedFields: character.lockedFields.includes(key) ? character.lockedFields.filter((f) => f !== key) : [...character.lockedFields, key] });

  const field = (f: FieldDef) => {
    const label = tx(`character.fields.${f.key}.label`);
    return (
      <Field
        key={f.key}
        fieldKey={f.key}
        label={label}
        placeholder={tx(`character.fields.${f.key}.placeholder`)}
        value={character[f.key]}
        multiline={f.multiline}
        maxLength={f.max}
        onChange={(v) => onChange({ [f.key]: v })}
        lock={{
          locked: character.lockedFields.includes(f.key),
          onToggle: () => toggleLock(f.key),
          lockLabel: t("character.lock.lockField", { field: label }),
          unlockLabel: t("character.lock.unlockField", { field: label }),
          lockedText: t("character.lock.locked"),
        }}
      />
    );
  };
  const fields = (list: FieldDef[]) => list.filter((f) => !(library && f.key === "relationships")).map(field);

  /** A fold for the less-used fields of one group. Open by default once any of them has text. */
  const more = (group: string, body: React.ReactNode) => {
    const filled = GROUPS[group as keyof typeof GROUPS]?.more.some((f) => character[f.key]?.trim());
    const isOpen = open[group] ?? !!filled;
    return (
      <div className="flex flex-col gap-4">
        <button type="button" className="px-focus flex items-center gap-2 border-b border-line py-3 text-left font-head font-semibold text-label" aria-expanded={isOpen} onClick={() => setOpen({ ...open, [group]: !isOpen })}>
          <PixelIcon name="down" size={12} className={isOpen ? "rotate-180" : ""} />
          {t("polish.advanced")}
        </button>
        {isOpen && body}
      </div>
    );
  };

  /** Jump to a written field from the sliders or the analysis ("edit this text"). */
  const editText = (key: CharacterTextField) => {
    const group = (Object.keys(GROUPS) as (keyof typeof GROUPS)[]).find((g) => [...GROUPS[g].main, ...GROUPS[g].more].some((f) => f.key === key)) ?? "identity";
    setTab(TAB_OF[group]);
    setOpen((o) => ({ ...o, [group]: true }));
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-field="${key}"] textarea, [data-field="${key}"] input`);
      el?.scrollIntoView({ block: "center" });
      el?.focus();
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <Tabs<StudioTab>
        idBase={base}
        label={t("studio.tabsLabel")}
        value={tab}
        onChange={setTab}
        items={[
          { id: "profile" as const, label: t("studio.tabs.profile"), icon: "pencil" as const },
          { id: "look" as const, label: t("studio.tabs.look"), icon: "image" as const },
          { id: "sliders" as const, label: t("studio.tabs.sliders"), icon: "heart" as const, badge: conflicts || (!library && character.behavior?.status === "pending" ? "!" : undefined) || undefined },
          { id: "story" as const, label: t("studio.tabs.story"), icon: "book" as const },
        ]}
      />

      <TabPanel id="profile" base={base} active={tab === "profile"} className="flex flex-col gap-6">
        <Panel title={t("studio.sections.identity")}>
          <div className="flex flex-col gap-6 md:flex-row md:items-start">
            {library ? (
              <PortraitSlot character={character} onChange={(portrait) => onChange({ portrait })} onClearArt={() => onChange({ art: null, portraits: undefined })} />
            ) : (
              <PortraitSlot character={character} onChange={(portrait) => onChange({ portrait })} onMakeSprite={() => setTab("look")} />
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">{fields(GROUPS.identity.main)}</div>
              {more("identity", <div className="flex flex-col gap-3">{fields(GROUPS.identity.more)}<GenderFields character={character} onChange={onChange} /></div>)}
            </div>
          </div>
        </Panel>
      </TabPanel>

      <TabPanel id="look" base={base} active={tab === "look"} className="flex flex-col gap-6">
        <Panel title={t("studio.sections.appearance")}>{fields(GROUPS.appearance.main)}</Panel>
        {!library && <SpriteStudio character={character} />}
      </TabPanel>

      <TabPanel id="sliders" base={base} active={tab === "sliders"} className="flex flex-col gap-6">
        <Panel title={t("studio.sections.inner")}>{fields(GROUPS.personality.main)}</Panel>
        <PersonalitySliders character={character} onChange={onChange} onEditText={editText} />
        {more("personality", <Panel title={t("studio.sections.voice")}><div className="grid gap-4 md:grid-cols-2">{fields(GROUPS.personality.more)}</div></Panel>)}
        {!library && <AnalysisPanel character={character} onChange={onChange} onEditField={editText} />}
      </TabPanel>

      <TabPanel id="story" base={base} active={tab === "story"} className="flex flex-col gap-6">
        <Panel title={t("studio.sections.ties")}><div className="grid gap-4 md:grid-cols-2">{fields(GROUPS.story.main)}</div></Panel>
        {more(
          "story",
          <>
            <Panel title={t("studio.sections.rules")}><div className="grid gap-4 md:grid-cols-2">{fields(GROUPS.story.more)}</div></Panel>
            <BoundaryEditor character={character} onChange={onChange} />
          </>,
        )}
      </TabPanel>
    </div>
  );
}
