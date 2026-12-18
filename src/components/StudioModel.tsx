"use client";
import { useState } from "react";
import { LowPolyAvatar } from "./LowPolyAvatar";
import { PixelButton } from "./ui/PixelButton";
import { DEFAULT_AVATAR, normalizeAvatar, randomAvatar, renderAvatar, renderPortrait, type AvatarLook } from "@/lib/avatar/layers";
import { gameActions } from "@/lib/gameStore";
import { useReducedMotion } from "@/lib/stage/useStage";
import { useSettings } from "@/lib/settingsStore";
import { useI18n } from "@/i18n";
import type { Character } from "@/lib/types";
function png(p: ReturnType<typeof renderAvatar>) {
  const canvas=document.createElement("canvas"); canvas.width=p.w;canvas.height=p.h;
  canvas.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(p.data),p.w,p.h),0,0);
  return canvas.toDataURL("image/png");
}
export function StudioModel({character,onCustomize}:{character:Character;onCustomize:()=>void}) {
  const {locale,t}=useI18n(), zh=locale==="zh-CN";
  const [draft,setDraft]=useState<AvatarLook|null>(null);
  const look=draft ?? normalizeAvatar(character.art?.avatar) ?? DEFAULT_AVATAR;
  const motion=useReducedMotion(useSettings().reduceMotion);
  function confirm(){if(!draft)return;gameActions.saveSprite({sprite:png(renderAvatar(draft)),portrait:png(renderPortrait(draft)),source:"edited",avatar:draft},character.name.trim()||t("common.unnamed"),character.id);setDraft(null);}
  return <div className="studio-model">
    <div className="studio-model-stage"><LowPolyAvatar look={look} reducedMotion={motion}/></div>
    <div className="flex gap-2"><PixelButton variant="ghost" onClick={()=>setDraft(randomAvatar())} className="flex-1">{zh?"生成":"Generate"}</PixelButton><PixelButton variant="primary" onClick={confirm} disabled={!draft} className="flex-1">{zh?"确认":"Confirm"}</PixelButton></div>
    <button className="editorial-text-link" onClick={onCustomize}>{zh?"自定义外观":"Customize appearance"}</button>
    {!draft && !character.art?.avatar && <p className="text-xs text-ink-soft">{zh?"默认模型预览":"Default model preview"}</p>}
  </div>;
}
