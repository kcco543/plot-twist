import type { AvatarLook, AvatarPart } from "./layers";

/** Coordinated clothes, not complete replacement characters. Faces, hair and skin stay untouched. */
export const WARDROBE = [
  { id: "ranger", clothes: { top: "vest", topColor: "#657449", bottom: "trousers", bottomColor: "#66503b", dress: "none", coat: "cloak", coatColor: "#405b4b", shoes: "boots", shoeColor: "#4d3528", hat: "none", accessory: "scarf", accentColor: "#d3a76a" } },
  { id: "city", clothes: { top: "hoodie", topColor: "#7486a8", bottom: "cuffed", bottomColor: "#394a63", dress: "none", coat: "none", shoes: "sneakers", shoeColor: "#e4d9c8", hat: "none", accessory: "bag", accentColor: "#ba776b" } },
  { id: "moon", clothes: { dress: "robe", dressColor: "#759b8d", coat: "none", shoes: "slippers", shoeColor: "#4d443d", hat: "none", accessory: "none", accentColor: "#d1b27c" } },
  { id: "starlight", clothes: { dress: "pinafore", dressColor: "#9889bb", coat: "none", shoes: "boots", shoeColor: "#584b70", hat: "witch", hatColor: "#5b527d", accessory: "bow", accentColor: "#e4bd7e" } },
] as const satisfies readonly { id: string; clothes: Partial<AvatarLook> }[];

export type WardrobeId = (typeof WARDROBE)[number]["id"];

export function applyWardrobe(look: AvatarLook, id: WardrobeId): AvatarLook {
  const preset = WARDROBE.find((p) => p.id === id);
  return preset ? { ...look, ...preset.clothes } : look;
}

/** When choosing separates, remove the dress that would otherwise hide the selection. */
export function chooseAvatarPart<K extends AvatarPart>(look: AvatarLook, part: K, value: AvatarLook[K]): AvatarLook {
  return { ...look, ...(part === "top" || part === "bottom" ? { dress: "none" as const } : {}), [part]: value };
}
