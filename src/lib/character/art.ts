import { getCharacterArt, type ArtAsset } from "@/assets/manifest";
import { paperPerson } from "@/assets/paperArt";
import type { Character } from "../types";

/** The art a character shows everywhere: their custom sprite if they have one, else the placeholder they picked. */
export function artFor(c: Pick<Character, "portrait" | "art" | "portraits">): { portrait: ArtAsset; sprite: ArtAsset; custom: boolean; thumbnail?: ArtAsset } {
  // The player's own avatar crop wins wherever a portrait is shown (sidebar, cards, dialogue).
  if (c.portraits) {
    const p = c.portraits;
    const base = c.art ? { src: c.art.sprite, width: c.art.smooth ? 256 : 32, height: c.art.smooth ? 256 : 32, placeholder: false, smooth: c.art.smooth } : getCharacterArt(c.portrait).sprite;
    return {
      portrait: { src: p.portraitAvatar, width: p.avatarW, height: p.avatarH, placeholder: false },
      sprite: base,
      thumbnail: { src: p.portraitThumbnail, width: p.avatarW, height: p.avatarH, placeholder: false },
      custom: true,
    };
  }
  if (c.art?.avatar) {
    return { portrait: { src: paperPerson(c.art.avatar,true), width:96,height:96,placeholder:false,smooth:true }, sprite: {src:paperPerson(c.art.avatar),width:32,height:32,placeholder:false,smooth:true}, custom:true };
  }
  if (c.art) {
    return {
      portrait: { src: c.art.portrait, width: 96, height: 96, placeholder: false, smooth: c.art.smooth },
      sprite: { src: c.art.sprite, width: c.art.smooth ? 256 : 32, height: c.art.smooth ? 256 : 32, placeholder: false, smooth: c.art.smooth },
      custom: true,
    };
  }
  return { ...getCharacterArt(c.portrait), custom: false };
}
