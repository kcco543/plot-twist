"use client";

import { useState } from "react";
import { PixelButton } from "@/components/ui/PixelButton";
import { useAiStatus, refreshAiStatus } from "@/lib/ai/client";
import { useI18n } from "@/i18n";

type Check = { service: "anthropic" | "openai" | "gemini" | "gemini-text" | "scenario"; model: string; result: "ok" | "missing" | "auth" | "model_missing" | "unreachable" };

/**
 * "Test connections": asks the server to check each AI key + model live
 * (a free Models API lookup, nothing is generated). "Key added" in the list
 * above only means a key is present; this says whether it actually works.
 */
export function AiConnectionCheck() {
  const { t, locale } = useI18n();
  const ai=useAiStatus();
  const locked=ai?.beta?.required && !ai.beta.unlocked;
  const [checks, setChecks] = useState<Check[] | null>(null);
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const run = async () => {
    setRunning(true);
    setFailed(false);
    setChecks(null);
    try {
      const r = await fetch("/api/ai/check?fresh=1", { cache: "no-store" });
      const data = await r.json();
      if (!r.ok || !Array.isArray(data.checks)) throw new Error("Connection check failed");
      setChecks(data.checks);
      await refreshAiStatus();
    } catch {
      setFailed(true);
    } finally {
      setRunning(false);
    }
  };
  return (
    <div className="mt-3 flex flex-col gap-2" data-ai-check>
      <PixelButton size="sm" variant="ghost" icon="sparkle" loading={running} disabled={!!locked} onClick={run} className="self-start">
        {t("settings.aiCheck")}
      </PixelButton>
      {locked && <p className="text-sm text-ink-soft">{t("beta.aiLocked")}</p>}
      {failed && <p className="text-sm text-coral-deep">{t("settings.aiCheckFailed")}</p>}
      {checks && (
        <ul className="flex flex-col gap-1 text-sm leading-snug" role="status">
          {checks.map((c) => (
            <li key={c.service+":"+c.model} className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span>
                {c.service === "scenario" ? (locale === "zh-CN" ? "Scenario（角色、地图）" : "Scenario (characters, maps)") : c.service === "gemini-text" ? (locale === "zh-CN" ? "Gemini 文本（对话、分析）" : "Gemini text (dialogue, analysis)") : c.service === "gemini" ? (locale === "zh-CN" ? "Gemini 图像（角色、地图）" : "Gemini images (characters, maps)") : t(`settings.aiService.${c.service}`)} <span className="font-label text-[9px] text-ink-mute">{c.model}</span>
              </span>
              <span className={`font-label text-[10px] uppercase ${c.result === "ok" ? "text-mint-deep" : "text-coral-deep"}`}>{t(`settings.aiResult.${c.result}`)}</span>
            </li>
          ))}
          <li className="text-ink-mute">{t("settings.aiCheckNote")}</li>
        </ul>
      )}
    </div>
  );
}
