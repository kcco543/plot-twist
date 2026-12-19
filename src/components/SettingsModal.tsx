"use client";

import { useState } from "react";
import Link from "next/link";
import { Modal } from "./ui/Modal";
import { Choice, Toggle } from "./ui/Choice";
import { BetaPanel } from "./BetaPanel";
import { AiConnectionCheck } from "./AiConnectionCheck";
import { PixelButton } from "./ui/PixelButton";
import { PixelIcon } from "./ui/PixelIcon";
import { LanguageSwitch } from "./LanguageSwitch";
import { updateSettings, useSettings } from "@/lib/settingsStore";
import { gameActions, useSave } from "@/lib/gameStore";
import { useActiveWorld } from "@/lib/saves/worldSaves";
import { DEFAULT_FREQUENCY, FREQUENCIES, type Frequency } from "@/lib/autonomy/frequency";
import { useI18n } from "@/i18n";
import type { EventFrequency, TextSpeed } from "@/lib/types";
import { useAiStatus } from "@/lib/ai/client";
import { eraseMaps } from "@/lib/mapGenerator";
import { useDevMode } from "@/lib/devMode";
import { clearAllKeepsakes } from "@/lib/keepsakes/store";

const Section = ({ children }: { children: React.ReactNode }) => <div className="border-t-[3px] border-dashed border-line pt-5">{children}</div>;

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, locale } = useI18n();
  const settings = useSettings();
  const devMode = useDevMode();
  const ai = useAiStatus();
  const save = useSave();
  const activeWorld = useActiveWorld();
  const [confirmErase, setConfirmErase] = useState(false);
  const [erased, setErased] = useState(false);

  const close = () => {
    setConfirmErase(false);
    setErased(false);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={t("settings.title")}
      closeLabel={t("common.close")}
      footer={
        <PixelButton variant="accent" onClick={close} icon="check">
          {t("common.done")}
        </PixelButton>
      }
    >
      <div className="flex flex-col gap-5">
        <Link href="/load" onClick={close} className="px-focus flex min-h-11 items-center justify-between rounded-md border border-line px-3 text-sm font-medium text-ink hover:bg-well">
          {locale === "zh-CN" ? "管理世界存档" : "Manage world saves"} <span aria-hidden="true">↗</span>
        </Link>
        <div className="flex flex-col gap-2">
          <p className="font-label text-xs uppercase tracking-wide text-label">{t("language.label")}</p>
          <LanguageSwitch full />
          <p className="text-sm text-ink-soft">{t("language.note")}</p>
        </div>
        <Section>
          <div className="flex flex-col gap-1">
            <Choice<TextSpeed>
              label={t("settings.textSpeed")}
              value={settings.textSpeed}
              onChange={(textSpeed) => updateSettings({ textSpeed })}
              options={(["slow", "normal", "fast", "instant"] as const).map((v) => ({ value: v, label: t(`settings.speeds.${v}`) }))}
            />
            <p className="text-sm text-ink-soft">{t("settings.textSpeedDesc")}</p>
          </div>
        </Section>
        <Section>
          <div className="flex flex-col gap-5">
            <Toggle label={t("settings.crt")} description={t("settings.crtDesc")} checked={settings.crt} onChange={(crt) => updateSettings({ crt })} onLabel={t("settings.on")} offLabel={t("settings.off")} />
            <Toggle
              label={t("settings.motion")}
              description={t("settings.motionDesc")}
              checked={settings.reduceMotion}
              onChange={(reduceMotion) => updateSettings({ reduceMotion })}
              onLabel={t("settings.on")}
              offLabel={t("settings.off")}
            />
            <Toggle
              label={t("settings.testPanel")}
              description={t("settings.testPanelDesc")}
              checked={settings.testPanel ?? false}
              onChange={(testPanel) => updateSettings({ testPanel })}
              onLabel={t("settings.on")}
              offLabel={t("settings.off")}
            />
            {devMode && (
              <Toggle
                label={t("settings.behaviorDebug")}
                description={t("settings.behaviorDebugDesc")}
                checked={settings.behaviorDebug ?? false}
                onChange={(behaviorDebug) => updateSettings({ behaviorDebug })}
                onLabel={t("settings.on")}
                offLabel={t("settings.off")}
              />
            )}
            {devMode && (
              <Toggle
                label={t("settings.relationshipInspector")}
                description={t("settings.relationshipInspectorDesc")}
                checked={settings.relationshipInspector ?? false}
                onChange={(relationshipInspector) => updateSettings({ relationshipInspector })}
                onLabel={t("settings.on")}
                offLabel={t("settings.off")}
              />
            )}
          </div>
        </Section>
        <Section>
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <Choice<EventFrequency>
                label={t("settings.eventFrequency")}
                value={settings.eventFrequency ?? "normal"}
                onChange={(eventFrequency) => updateSettings({ eventFrequency })}
                options={(["calm", "normal", "chaotic"] as const).map((v) => ({ value: v, label: t(`settings.frequencies.${v}`) }))}
              />
              <p className="text-sm text-ink-soft">{t("settings.eventFrequencyDesc")}</p>
            </div>
            {activeWorld && <AutonomyFrequency value={save.observation?.frequency ?? DEFAULT_FREQUENCY} />}
            <Toggle
              label={t("settings.aiStory")}
              description={t("settings.aiStoryDesc")}
              checked={settings.aiStory ?? true}
              onChange={(aiStory) => updateSettings({ aiStory })}
              onLabel={t("settings.on")}
              offLabel={t("settings.off")}
            />
            <div>
              <p className="font-label text-xs uppercase tracking-wide text-label">{t("settings.aiTitle")}</p>
              <ul className="mt-2 flex flex-col gap-1 text-base">
                {(
                  [
                    ["aiText", ai?.text],
                    ["aiImage", ai?.image],
                  ] as const
                ).map(([key, on]) => (
                  <li key={key} className="flex items-center justify-between gap-3">
                    <span>{t(`settings.${key}`)}</span>
                    <span className={`font-label text-[10px] uppercase ${ai === null ? "text-ink-mute" : on ? "text-mint-deep" : "text-coral-deep"}`}>
                      {ai === null ? t("settings.aiChecking") : on ? t("settings.aiReady") : t("settings.aiMissing")}
                    </span>
                  </li>
                ))}
              </ul>
              <AiConnectionCheck />
              <div className="mt-4"><BetaPanel /></div>
              {ai?.mode && (
                <p className="mt-3 text-sm text-ink-soft" data-ai-mode={ai.mode}>
                  {t("settings.aiMode", { mode: t(`settings.aiModes.${ai.mode}`) })}
                </p>
              )}
              {process.env.NODE_ENV !== "production" && (
                <a href="/dev/usage" target="_blank" rel="noopener" className="mt-1 inline-block text-sm underline">
                  {t("settings.usageDashboard")}
                </a>
              )}
            </div>
          </div>
        </Section>
        <Section>
          <p className="flex items-center gap-2 font-label text-xs uppercase tracking-wide text-label">
            <PixelIcon name="offline" size={12} /> {t("settings.offlineTitle")}
          </p>
          <ul className="mt-2 flex flex-col gap-1.5 text-base leading-snug">
            <li className="flex gap-2">
              <PixelIcon name="check" size={12} className="mt-1.5 text-mint-deep" />
              <span>{t("settings.offlineReady")}</span>
            </li>
            <li className="flex gap-2 text-ink-soft">
              <PixelIcon name="clock" size={12} className="mt-1.5 text-label" />
              <span>{t("settings.offlineFuture")}</span>
            </li>
          </ul>
        </Section>
        <Section>
          <p className="font-label text-xs uppercase tracking-wide text-coral-deep">{t("settings.danger")}</p>
          <p className="mt-1 mb-3 text-base text-ink-soft">{t("settings.dangerDesc")}</p>
          {erased ? (
            <p role="status" className="font-label text-xs uppercase text-mint-deep">
              {t("settings.erased")}
            </p>
          ) : confirmErase ? (
            <div className="flex flex-wrap gap-3">
              <PixelButton
                variant="danger"
                size="sm"
                icon="trash"
                onClick={() => {
                  gameActions.eraseAll();
                  void eraseMaps();
                  void clearAllKeepsakes();
                  setConfirmErase(false);
                  setErased(true);
                }}
              >
                {t("settings.eraseConfirm")}
              </PixelButton>
              <PixelButton variant="ghost" size="sm" onClick={() => setConfirmErase(false)}>
                {t("common.cancel")}
              </PixelButton>
            </div>
          ) : (
            <PixelButton variant="ghost" size="sm" icon="trash" onClick={() => setConfirmErase(true)}>
              {t("settings.erase")}
            </PixelButton>
          )}
        </Section>
      </div>
    </Modal>
  );
}

/** Per world: how often characters consider interacting on their own while you watch. */
export function AutonomyFrequency({ value }: { value: Frequency }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-1" data-autonomy-frequency={value}>
      <Choice<Frequency>
        label={t("settings.autoFrequency")}
        value={value}
        onChange={(f) => gameActions.setObservationFrequency(f)}
        options={FREQUENCIES.map((v) => ({ value: v, label: t(`settings.autoFrequencies.${v}`) }))}
      />
      <p className="text-sm text-ink-soft">{t(`settings.autoFrequencyDesc.${value}`)}</p>
      <p className="text-sm text-ink-mute">{t("settings.autoFrequencyNote")}</p>
    </div>
  );
}
