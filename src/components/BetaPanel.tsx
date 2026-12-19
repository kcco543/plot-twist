"use client";

import { useId, useState, type FormEvent } from "react";
import { lockBeta, unlockBeta, useAiStatus, type UnlockResult } from "@/lib/ai/client";
import { useI18n } from "@/i18n";

/**
 * Public beta information: where saves live, AI status, and
 * the tester-code form that turns the AI on for this browser. The code is
 * checked on the server (/api/beta/unlock); this form only sends it.
 */
export function BetaPanel() {
  const { t } = useI18n();
  const ai = useAiStatus();
  const id = useId();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Exclude<UnlockResult, { ok: true }>["error"] | null>(null);

  const beta = ai?.beta;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !code.trim()) return;
    setBusy(true);
    setError(null);
    const r = await unlockBeta(code);
    setBusy(false);
    if (r.ok) setCode("");
    else setError(r.error);
  };

  return (
    <div className="planet-beta">
      <h2 className="planet-beta-title">{t("beta.title")}</h2>
      <div className="planet-beta-content">
        <p>{t("beta.savesNote")}</p>
        {beta && !beta.textAvailable && !beta.imageAvailable && <p role="status" className="planet-beta-status">{t("beta.aiUnavailable")}</p>}

        {beta?.required && !beta.unlocked && (
          <form onSubmit={submit} className="planet-beta-form">
            <p className="planet-beta-status">{t("beta.aiLocked")}</p>
            <label htmlFor={id} className="planet-beta-label">
              {t("beta.codeLabel")}
            </label>
            <div className="planet-beta-field">
              <input
                id={id}
                className="planet-beta-input"
                value={code}
                maxLength={100}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder={t("beta.codePlaceholder")}
                aria-describedby={error ? `${id}-err` : undefined}
                onChange={(e) => setCode(e.target.value)}
              />
              <button type="submit" className="planet-beta-action" disabled={busy || !code.trim()} aria-busy={busy}>
                {busy ? t("beta.checking") : t("beta.unlock")}
              </button>
            </div>
            {error && (
              <p id={`${id}-err`} role="alert" className="planet-beta-error">
                {t(`beta.err.${error}`)}
              </p>
            )}
          </form>
        )}

        {beta?.unlocked && (beta.required || beta.textAvailable || beta.imageAvailable) && (
          <div className="planet-beta-details">
            <p className="planet-beta-status">{t("beta.aiUnlocked")}</p>
            {beta.allowance && <p>{t("beta.allowance", { text: beta.allowance.text, auto: beta.allowance.auto })}</p>}
            <p>{beta.imageAvailable && beta.allowance ? t("beta.imagesOn", { images: beta.allowance.images }) : t("beta.imagesOff")}</p>
            {beta.required && (
              <div>
                <button type="button" className="planet-beta-action planet-beta-secondary" onClick={() => void lockBeta()}>
                  {t("beta.lock")}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
