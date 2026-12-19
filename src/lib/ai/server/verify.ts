import "server-only";
import { scenarioHeaders } from "./scenario";
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { IMAGE_MODEL, IMAGE_PROVIDER, TEXT_MODEL, TALK_MODEL, STORY_MODEL, AUTO_TALK_MODEL, imageConfigured, textConfigured, textProvider, GEMINI_TEXT_MODEL } from "./config";

/**
 * LIVE KEY CHECK — asks each provider whether the configured key works and
 * the configured model exists, WITHOUT generating anything (a Models API
 * lookup costs nothing). The answer never contains the key itself.
 *
 *   ok             the key was accepted and the model is listed
 *   missing        no key in the server environment
 *   auth           the provider rejected the key
 *   model_missing  the key works but this model isn't available to it
 *   unreachable    the provider couldn't be reached (network, outage)
 */
export type KeyCheck = { service: "anthropic" | "openai" | "gemini" | "gemini-text" | "scenario"; uses: string; model: string; result: "ok" | "missing" | "auth" | "model_missing" | "unreachable"; detail?: string };

let cache: { at: number; checks: KeyCheck[] } | null = null;
const CACHE_MS = 60_000;

async function checkAnthropic(model: string): Promise<KeyCheck> {
  const base = { service: "anthropic" as const, uses: "dialogue, personality analysis, feedback refinement, photo and gift reactions", model };
  if (!textConfigured()) return { ...base, result: "missing" };
  try {
    await new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 0, timeout: 10_000 }).models.retrieve(model);
    return { ...base, result: "ok" };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) return { ...base, result: "auth" };
    if (err instanceof Anthropic.NotFoundError) return { ...base, result: "model_missing" };
    return { ...base, result: "unreachable", detail: err instanceof Anthropic.APIError ? `HTTP ${err.status ?? "?"}` : undefined };
  }
}

async function checkOpenAI(): Promise<KeyCheck> {
  const base = { service: "openai" as const, uses: "pixel character generation, map generation, region edits, gift pictures", model: IMAGE_MODEL };
  if (IMAGE_PROVIDER !== "openai" || !imageConfigured()) return { ...base, result: "missing" };
  try {
    await new OpenAI({ apiKey: process.env.OPENAI_API_KEY, maxRetries: 0, timeout: 10_000 }).models.retrieve(IMAGE_MODEL);
    return { ...base, result: "ok" };
  } catch (err) {
    if (err instanceof OpenAI.AuthenticationError || err instanceof OpenAI.PermissionDeniedError) return { ...base, result: "auth" };
    if (err instanceof OpenAI.NotFoundError) return { ...base, result: "model_missing" };
    return { ...base, result: "unreachable", detail: err instanceof OpenAI.APIError ? `HTTP ${err.status ?? "?"}` : undefined };
  }
}

/** Gemini's Models API checks the key without spending image quota. */
async function checkGemini(text = false): Promise<KeyCheck> {
  const base = text ? { service: "gemini-text" as const, uses: "dialogue and analysis", model: GEMINI_TEXT_MODEL } : { service: "gemini" as const, uses: "map and character images", model: IMAGE_MODEL };
  if (!(text ? textConfigured() : imageConfigured())) return { ...base, result: "missing" };
  try {
    const name = base.model.replace(/^models\//, "");
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(name)}`, {
      headers: { "x-goog-api-key": process.env.GEMINI_API_KEY! }, signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 401 || res.status === 403) return { ...base, result: "auth" };
    if (res.status === 404) return { ...base, result: "model_missing" };
    if (!res.ok) return { ...base, result: "unreachable", detail: `HTTP ${res.status}` };
    const data = await res.json() as { supportedGenerationMethods?: string[] };
    return { ...base, result: data.supportedGenerationMethods?.includes("generateContent") ? "ok" : "model_missing" };
  } catch { return { ...base, result: "unreachable" }; }
}
async function checkScenario(): Promise<KeyCheck> {
  const base = { service: "scenario" as const, uses: "character and map images", model: IMAGE_MODEL };
  if (!imageConfigured()) return { ...base, result: "missing" };
  try {
    const r = await fetch("https://api.cloud.scenario.com/v1/models/" + encodeURIComponent(IMAGE_MODEL), { headers: scenarioHeaders(), signal: AbortSignal.timeout(10_000), redirect: "error" });
    return { ...base, result: r.ok ? "ok" : r.status === 401 || r.status === 403 ? "auth" : r.status === 404 ? "model_missing" : "unreachable" };
  } catch { return { ...base, result: "unreachable" }; }
}
export async function verifyKeys(force = false): Promise<KeyCheck[]> {
  if (!force && cache && Date.now() - cache.at < CACHE_MS) return cache.checks;
  const checks = await Promise.all([...(textProvider() === "gemini" ? [checkGemini(true)] : Array.from(new Set([TEXT_MODEL,TALK_MODEL,STORY_MODEL,AUTO_TALK_MODEL])).map(checkAnthropic)), IMAGE_PROVIDER === "scenario" ? checkScenario() : IMAGE_PROVIDER === "gemini" ? checkGemini() : checkOpenAI()]);
  cache = { at: Date.now(), checks };
  return checks;
}
