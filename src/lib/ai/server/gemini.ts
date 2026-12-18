import "server-only";
import { AiError } from "./claude";
import type { ImageProvider } from "./image";

/**
 * GEMINI IMAGE PROVIDER (optional, OFF by default)
 * --------------------------------------------------------------------------
 * Gemini image generation is a PAID feature of the Gemini API (no free tier
 * for image models as of Dec 2026: https://ai.google.dev/gemini-api/docs/pricing).
 * So this provider is only used when ALL of these server variables are set:
 *   IMAGE_PROVIDER=gemini
 *   GEMINI_API_KEY=...            server-side only; never sent to the browser or logged
 *   GEMINI_IMAGE_MODEL=...        an image model id from the docs, chosen on purpose
 * The same limits as the OpenAI provider apply in front of it: the per-route
 * single-request lock, the per-visitor rate limits and the daily beta quotas
 * (BETA_IMAGES_PER_DAY defaults to 0). With nothing set, the app stays offline.
 *
 * Gemini cannot paint a transparent background, so it is asked for a flat
 * white one; the in-browser converter (lib/sprites/pixelize.ts) removes flat
 * backgrounds. Called through plain fetch, so no extra package is needed.
 */

export const GEMINI_IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || "";
export const geminiConfigured = () => Boolean(process.env.GEMINI_API_KEY && GEMINI_IMAGE_MODEL);

type Part = { text?: string; inlineData?: { mimeType: string; data: string }; inline_data?: { mime_type: string; data: string } };

/** Map an HTTP failure to the app's error codes. Exported for tests. */
export function geminiError(status: number, body: string): AiError {
  const text = body.toLowerCase();
  if (status === 401 || status === 403) return new AiError("auth", "The Gemini API key was rejected");
  if (status === 402 || /billing|free tier|limit: 0|quota/.test(text)) return new AiError("billing", "Gemini image generation needs a paid (billing-enabled) Gemini API project, or its spending limit was reached");
  if (status === 429) return new AiError("rate_limited", "Rate limited, try again in a moment");
  if (status === 400) return new AiError("refused", "The image service declined this request");
  return new AiError("failed", `Image service error ${status}`);
}

/** Pull the first image out of a generateContent response. Exported for tests. */
export function firstImage(json: unknown): Buffer {
  const parts: Part[] = (json as { candidates?: { content?: { parts?: Part[] } }[] })?.candidates?.[0]?.content?.parts ?? [];
  for (const p of parts) {
    const data = p.inlineData?.data ?? p.inline_data?.data;
    if (data) return Buffer.from(data, "base64");
  }
  throw new AiError("invalid_output", "The image service returned no image");
}

async function generate(parts: Part[], aspectRatio: "1:1" | "3:2"): Promise<Buffer> {
  if (!geminiConfigured()) throw new AiError("not_configured", "Gemini image generation is not configured");
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_IMAGE_MODEL)}:generateContent`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      // The key travels in a header, never in the URL (URLs end up in logs).
      headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
      body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio } } }),
      signal: AbortSignal.timeout(150_000),
    });
  } catch {
    throw new AiError("failed", "Could not reach the image service");
  }
  if (!res.ok) throw geminiError(res.status, await res.text().catch(() => ""));
  return firstImage(await res.json());
}

const FLAT = "Plain flat solid white background, nothing else behind the subject.";

export const geminiProvider: ImageProvider = {
  id: "gemini",
  model: GEMINI_IMAGE_MODEL,
  generateSprite: ({ image, mime, prompt }) =>
    generate([{ text: prompt.replace(/no background: fully transparent background\.?/i, FLAT) }, { inline_data: { mime_type: mime, data: image.toString("base64") } }], "1:1"),
  generateMap: ({ prompt }) => generate([{ text: prompt }], "3:2"),
  generateItem: ({ prompt }) => generate([{ text: prompt.replace(/no background: fully transparent background\.?/i, FLAT) }], "1:1"),
  // No mask-based inpainting here: the edit route answers "unsupported".
};
