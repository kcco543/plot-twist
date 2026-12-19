import "server-only";

/**
 * AI configuration. Keys are read from server environment variables only
 * (.env.local in development) and never sent to the browser.
 *   ANTHROPIC_API_KEY   dialogue, story wording, personality analysis (Claude)
 *   OPENAI_API_KEY      pixel character + map generation (OpenAI image model)
 *   GEMINI_API_KEY      text if no Anthropic key, or TEXT_PROVIDER=gemini;
 *                       images only with IMAGE_PROVIDER=gemini and GEMINI_IMAGE_MODEL
 * Optional: OPENAI_IMAGE_MODEL, IMAGE_PROVIDER, AI_DISABLED=1, AI_TALK_MOCK=1
 * (TEST replies in development only).
 *
 * Which Claude model each feature uses (cheapest that does the job well):
 *   ANTHROPIC_MODEL        personality analysis + feedback refinement (rare, complex)  default claude-opus-5-5
 *   ANTHROPIC_TALK_MODEL   conversations, photo and gift reactions (frequent)          default claude-sonnet-5-5
 *   ANTHROPIC_STORY_MODEL  wording of story beats the engine already decided           default claude-haiku-5-5
 *   ANTHROPIC_AUTO_TALK_MODEL  autonomous conversations between characters (batched)  default = story model
 * Usage modes, limits and the usage dashboard: see usage.ts.
 */
/** Prefer an existing Claude configuration; a Gemini key alone enables Gemini text. */
export const textProvider = () => (process.env.TEXT_PROVIDER || (process.env.ANTHROPIC_API_KEY ? "anthropic" : process.env.GEMINI_API_KEY ? "gemini" : "anthropic")).toLowerCase();
export const GEMINI_TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || "gemini-3.1-flash-lite";
export const TEXT_MODEL = textProvider() === "gemini" ? GEMINI_TEXT_MODEL : process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
export const TALK_MODEL = textProvider() === "gemini" ? GEMINI_TEXT_MODEL : process.env.ANTHROPIC_TALK_MODEL || "claude-sonnet-5-5";
export const STORY_MODEL = textProvider() === "gemini" ? GEMINI_TEXT_MODEL : process.env.ANTHROPIC_STORY_MODEL || "claude-haiku-5-5";
/** Autonomous character-to-character conversations (one request writes a whole short exchange). */
export const AUTO_TALK_MODEL = textProvider() === "gemini" ? GEMINI_TEXT_MODEL : process.env.ANTHROPIC_AUTO_TALK_MODEL || STORY_MODEL;
export const IMAGE_PROVIDER = (process.env.IMAGE_PROVIDER || "openai").toLowerCase();
export const IMAGE_MODEL = IMAGE_PROVIDER === "scenario" ? process.env.SCENARIO_IMAGE_MODEL || "model_google-gemini-nano-banana-3" : IMAGE_PROVIDER === "gemini" ? process.env.GEMINI_IMAGE_MODEL || "" : process.env.OPENAI_IMAGE_MODEL || "gpt-image-2.5-flare";

const disabled = () => process.env.AI_DISABLED === "1";

export const textConfigured = () => !disabled() && (textProvider() === "gemini" ? Boolean(process.env.GEMINI_API_KEY) : textProvider() === "anthropic" && Boolean(process.env.ANTHROPIC_API_KEY));
export const imageConfigured = () =>
  !disabled() &&
  ((IMAGE_PROVIDER === "scenario" && Boolean(process.env.SCENARIO_API_KEY && process.env.SCENARIO_API_SECRET)) ||
    (IMAGE_PROVIDER === "openai" && Boolean(process.env.OPENAI_API_KEY)) ||
    // Gemini needs the key AND a deliberately chosen model (image generation is paid).
    (IMAGE_PROVIDER === "gemini" && Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_IMAGE_MODEL)));

/** Developer test double for conversations: never in production, never labelled as AI. */
export const talkMock = () => process.env.AI_TALK_MOCK === "1" && process.env.NODE_ENV !== "production";

export type AiMode = "offline" | "balanced" | "full";
export type AiStatus = { text: boolean; image: boolean; textModel: string | null; imageModel: string | null; imageProvider?: string; talk: "ai" | "mock" | null; mode: AiMode };

/** `mode` comes from usage.ts (passed in to keep this file free of state). Offline turns every Claude feature off. */
export function aiStatus(mode: AiMode = "balanced"): AiStatus {
  const text = textConfigured() && mode !== "offline";
  return {
    text,
    image: imageConfigured(),
    textModel: text ? (textProvider() === "gemini" ? GEMINI_TEXT_MODEL : TALK_MODEL) : null,
    imageModel: imageConfigured() ? IMAGE_MODEL : null,
    imageProvider: IMAGE_PROVIDER,
    talk: text ? "ai" : mode !== "offline" && talkMock() ? "mock" : null,
    mode,
  };
}
