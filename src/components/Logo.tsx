"use client";

import { useI18n } from "@/i18n";

/**
 * The PLOT TWIST! wordmark: the one place the brand pixel face (Silkscreen)
 * is used. Flat, no candy shadows. The "!" is the single sage mark, and on
 * hover it tips over, the smallest possible plot twist.
 * In Chinese a subtitle in the interface face sits underneath.
 */
export function Logo({ size = "lg" }: { size?: "sm" | "lg" }) {
  const { t } = useI18n();
  if (size === "sm") {
    return (
      <span className="lp-logo font-brand text-[13px] font-normal leading-none tracking-[0.02em] text-ink sm:text-[15px]">
        PLOT TWIST<span className="lp-logo-bang inline-block text-label">!</span>
      </span>
    );
  }
  const subtitle = t("title.subtitle");
  return (
    <div className="lp-logo flex select-none flex-col items-start">
      <h1 aria-label="PLOT TWIST!" className="font-brand text-[44px] font-normal leading-[0.92] tracking-[0.01em] text-ink min-[400px]:text-[52px] sm:text-[84px] lg:text-[104px]">
        <span className="block">PLOT</span>
        <span className="block">
          TWIST<span className="lp-logo-bang inline-block text-label">!</span>
        </span>
      </h1>
      {subtitle && <p className="mt-3 text-lg font-medium tracking-[0.2em] text-ink-soft sm:text-xl">{subtitle}</p>}
    </div>
  );
}
