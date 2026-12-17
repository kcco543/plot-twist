/** Original 32px dress-up artwork. Every shape is a whole-pixel cluster. */
export const HAIR = ["short", "bob", "long", "bun"] as const;
export const OUTFITS = ["sweater", "coat", "dress", "overalls"] as const;
export const ACCESSORIES = ["none", "bow", "glasses", "hat"] as const;
export const HAIR_COLORS = ["#453046", "#744838", "#d0a16a", "#a56c9b", "#698a99"] as const;
export const CLOTH_COLORS = ["#9c83bf", "#668f83", "#c96776", "#d8a458", "#657da9"] as const;
export const SKIN_COLORS = ["#f8d6ba", "#dfab87", "#b97959", "#86533f"] as const;
export type Look = { hair: typeof HAIR[number]; outfit: typeof OUTFITS[number]; accessory: typeof ACCESSORIES[number]; hairColor: string; clothColor: string; skin: string };
export const DEFAULT_LOOK: Look = { hair: "bob", outfit: "sweater", accessory: "none", hairColor: HAIR_COLORS[0], clothColor: CLOTH_COLORS[0], skin: SKIN_COLORS[0] };

export function drawLook(ctx: CanvasRenderingContext2D, look: Look) {
  const rect = (x: number, y: number, w: number, h: number, color: string) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  const shade = (color: string, amount: number) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, parseInt(color.slice(i, i + 2), 16) + amount)).toString(16).padStart(2, "0")).join("");
  const ink = "#392a48", hair = look.hairColor, cloth = look.clothColor, skin = look.skin;
  ctx.clearRect(0, 0, 32, 32);
  // Back hair, body silhouette, shoes.
  if (look.hair === "long") { rect(7, 8, 18, 15, ink); rect(8, 8, 16, 14, hair); }
  rect(10, 18, 12, 11, ink); rect(8, 20, 16, 5, ink);
  rect(9, 21, 4, 3, skin); rect(19, 21, 4, 3, shade(skin, -12));
  rect(11, 27, 4, 4, ink); rect(17, 27, 4, 4, ink);
  rect(11, 29, 4, 1, "#886e81"); rect(17, 29, 4, 1, "#886e81");
  rect(11, 19, 10, 8, cloth); rect(9, 20, 3, 2, cloth); rect(20, 20, 3, 2, shade(cloth, -25));
  rect(11, 25, 10, 2, shade(cloth, -25));
  if (look.outfit === "dress") { rect(9, 25, 14, 4, ink); rect(10, 25, 12, 3, cloth); rect(10, 27, 12, 1, shade(cloth, -22)); }
  if (look.outfit === "coat") { rect(15, 20, 2, 6, ink); rect(13, 20, 2, 2, shade(cloth, 30)); rect(17, 20, 2, 2, shade(cloth, 30)); rect(17, 23, 1, 1, "#f6d58b"); }
  if (look.outfit === "overalls") { rect(12, 19, 2, 6, "#e4c8a0"); rect(18, 19, 2, 6, "#e4c8a0"); rect(12, 23, 8, 4, "#e4c8a0"); rect(14, 24, 4, 2, "#b49a82"); }
  if (look.outfit === "sweater") { rect(12, 23, 8, 1, shade(cloth, 35)); }
  // Head, skin, hair fringe, ears and face.
  rect(9, 4, 14, 15, ink); rect(7, 7, 18, 9, ink); rect(8, 10, 16, 6, skin); rect(10, 6, 12, 12, skin); rect(11, 16, 10, 2, shade(skin, -12));
  rect(8, 6, 16, 5, hair); rect(10, 3, 12, 6, ink); rect(10, 4, 12, 5, hair); rect(11, 4, 7, 1, shade(hair, 35));
  if (look.hair === "short") { rect(8, 8, 3, 3, hair); rect(19, 8, 5, 2, hair); }
  if (look.hair === "bob" || look.hair === "long") { rect(8, 8, 3, 9, hair); rect(21, 8, 3, 9, hair); rect(12, 7, 5, 2, hair); }
  if (look.hair === "bun") { rect(19, 1, 5, 5, ink); rect(20, 1, 3, 4, hair); rect(8, 8, 3, 3, hair); rect(20, 8, 4, 3, hair); }
  rect(12, 12, 2, 2, ink); rect(18, 12, 2, 2, ink);
  rect(10, 15, 2, 1, "#d98683"); rect(20, 15, 2, 1, "#d98683"); rect(15, 15, 2, 1, shade(skin, -35));
  if (look.accessory === "bow") { rect(9, 5, 3, 3, "#ed91b4"); rect(13, 5, 3, 3, "#ed91b4"); rect(12, 6, 1, 1, "#fff0ae"); }
  if (look.accessory === "glasses") { rect(10, 11, 5, 1, ink); rect(17, 11, 5, 1, ink); rect(10, 14, 5, 1, ink); rect(17, 14, 5, 1, ink); rect(10, 12, 1, 2, ink); rect(14, 12, 1, 2, ink); rect(17, 12, 1, 2, ink); rect(21, 12, 1, 2, ink); rect(15, 12, 2, 1, ink); }
  if (look.accessory === "hat") { rect(10, 1, 12, 5, ink); rect(11, 1, 10, 4, cloth); rect(7, 5, 18, 2, ink); rect(8, 5, 16, 1, shade(cloth, 30)); }
}
