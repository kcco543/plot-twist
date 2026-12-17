"use client";

import { useState, useCallback } from "react";
import { characterArt, environmentArt } from "@/assets/manifest";
import { useI18n } from "@/i18n";
import { Modal } from "./ui/Modal";
import { PixelButton } from "./ui/PixelButton";

export function HomeStory({ onPlay }: { onPlay: () => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"intro" | "share" | "wait">("intro");
  const close = useCallback(() => setOpen(false), []);
  return <>
    <PixelButton variant="calm" size="md" icon="book" onClick={() => { setStep("intro"); setOpen(true); }}>{t("polish.storyButton")}</PixelButton>
    <Modal open={open} onClose={close} title={t("polish.storyTitle")} closeLabel={t("common.close")} size="lg">
      <div className="flex flex-col gap-4" data-home-story>
        <div className="relative aspect-[5/3] overflow-hidden bg-plum">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={environmentArt.otherworld.interior.src} alt="" className="pixelated absolute inset-0 size-full" />
          {[1, 2, 0].map((n) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={n} src={characterArt[n].sprite.src} alt="" className={`pixelated absolute w-[12%] ${step !== "intro" && n === 2 ? "animate-bob" : ""}`} style={{left: `${30 + [1, 2, 0].indexOf(n) * 18}%`, bottom: "16%"}} />
          ))}
        </div>
        <div aria-live="polite" className="min-h-24">
          <p className="font-label text-xs uppercase text-label">{t(step === "intro" ? "polish.storySpeaker" : "polish.storyEnding")}</p>
          <p className="mt-2 text-lg leading-relaxed">{t(step === "intro" ? "polish.storyIntro" : step === "share" ? "polish.storyShareEnd" : "polish.storyWaitEnd")}</p>
        </div>
        {step === "intro" ? <div className="grid gap-2 sm:grid-cols-2">
          <PixelButton variant="magic" onClick={() => setStep("share")}>{t("polish.storyShare")}</PixelButton>
          <PixelButton variant="calm" onClick={() => setStep("wait")}>{t("polish.storyWait")}</PixelButton>
        </div> : <div className="flex flex-wrap gap-2">
          <PixelButton variant="ghost" icon="undo" onClick={() => setStep("intro")}>{t("polish.storyAgain")}</PixelButton>
          <PixelButton variant="primary" icon="play" onClick={() => { close(); onPlay(); }}>{t("quickstart.play")}</PixelButton>
        </div>}
      </div>
    </Modal>
  </>;
}
