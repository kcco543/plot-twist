import "server-only";
import { AiError } from "./claude";
import type { ImageProvider } from "./image";

export const SCENARIO_MODEL = process.env.SCENARIO_IMAGE_MODEL || "model_google-gemini-nano-banana-3";
const API = "https://api.cloud.scenario.com/v1";
const CDN = "cdn.cloud.scenario.com";
export const scenarioConfigured = () => Boolean(process.env.SCENARIO_API_KEY && process.env.SCENARIO_API_SECRET);
export function scenarioHeaders() {
  return { Authorization: "Basic " + Buffer.from(`${process.env.SCENARIO_API_KEY}:${process.env.SCENARIO_API_SECRET}`).toString("base64"), "Content-Type": "application/json" };
}
export function scenarioError(status: number): AiError {
  if (status === 401 || status === 403) return new AiError("auth", "Scenario rejected the API credentials or plan");
  if (status === 402) return new AiError("billing", "Scenario credits or billing are required");
  if (status === 429) return new AiError("rate_limited", "Scenario rate limit reached");
  if (status === 400) return new AiError("refused", "Scenario rejected the generation parameters");
  return new AiError("failed", `Scenario service error ${status}`);
}
type Job = { jobId?: string; status?: string; metadata?: { assetIds?: string[] } };
type Result = { job?: Job; asset?: { id?: string; url?: string }; url?: string };
async function request(path: string, signal: AbortSignal, body?: object): Promise<Result> {
  const res = await fetch(API + path, { headers: scenarioHeaders(), signal, redirect: "error", ...(body ? { method: "POST", body: JSON.stringify(body) } : {}) });
  if (!res.ok) {
    // Log only the endpoint class and code; never credentials, prompts or signed URLs.
    console.warn("[scenario] HTTP", res.status, path.split("?")[0].split("/").slice(0, 2).join("/"));
    throw scenarioError(res.status);
  }
  return await res.json();
}

/** Follow only bounded HTTPS redirects on the documented CDN; never forward API auth. */
async function downloadImage(url: string, signal: AbortSignal): Promise<Buffer> {
  let target = new URL(url);
  for (let i = 0; i < 4; i++) {
    if (target.protocol !== "https:" || target.hostname !== CDN || target.port || target.username || target.password)
      throw new AiError("invalid_output", "Unexpected Scenario download host");
    const image = await fetch(target, { signal, redirect: "manual" });
    if ([301, 302, 303, 307, 308].includes(image.status)) {
      const location = image.headers.get("location");
      if (!location) throw new AiError("invalid_output", "Scenario download redirect has no destination");
      target = new URL(location, target);
      continue;
    }
    if (!image.ok) {
      console.warn("[scenario] CDN HTTP", image.status);
      throw new AiError("failed", "Scenario image download failed");
    }
    return Buffer.from(await image.arrayBuffer());
  }
  throw new AiError("invalid_output", "Too many Scenario download redirects");
}

/** One paid generation per request. No automatic re-submission after a timeout. */
export async function generateScenario(prompt: string, kind: "map" | "sprite" | "item", reference?: { image: Buffer; mime: string }): Promise<Buffer> {
  if (!scenarioConfigured()) throw new AiError("not_configured", "Scenario is not configured");
  const signal = AbortSignal.timeout(155_000);
  const isMap = kind === "map";
  const project = process.env.SCENARIO_PROJECT_ID;
  const query = project ? `?projectId=${encodeURIComponent(project)}` : "";
  const styleAsset = process.env.SCENARIO_STYLE_ASSET_ID;
  const referenceImages: string[] = styleAsset ? [styleAsset] : [];
  let phase = "prepare";
  try {
    if (reference) {
      phase = "upload reference";
      if (reference.image.length >= 4 * 1024 * 1024) throw new AiError("invalid_output", "Scenario reference must be below 4 MB");
      const uploaded = await request("/assets" + query, signal, { name: "plot-twist-reference", image: reference.image.toString("base64") });
      if (!uploaded.asset?.id) throw new AiError("invalid_output", "Scenario did not return a reference ID");
      referenceImages.unshift(uploaded.asset.id);
    }
    const payload = {
      prompt: prompt + (reference ? "\nThe first reference is the player character; preserve its identity." : "") + (styleAsset ? "\nThe last reference is an art-direction sample only; never copy its subject or layout." : ""),
      aspectRatio: isMap ? "3:2" : "1:1",
      resolution: isMap ? (process.env.SCENARIO_MAP_RESOLUTION === "4K" ? "4K" : "2K") : "1K",
      background: isMap ? "opaque" : "transparent", outputFormat: "png", numOutputs: 1,
      ...(referenceImages.length ? { referenceImages } : {}),
    };
    phase = "submit generation";
    let { job } = await request(`/generate/custom/${encodeURIComponent(SCENARIO_MODEL)}` + query, signal, payload);
    const id = job?.jobId;
    if (!id) throw new AiError("invalid_output", "Scenario did not return a job ID");
    phase = "poll generation";
    while (job?.status !== "success") {
      if (["failure","failed","canceled","cancelled"].includes(job?.status ?? "")) throw new AiError("failed", "Scenario generation did not complete");
      await new Promise(resolve => setTimeout(resolve, 2000));
      ({ job } = await request(`/jobs/${encodeURIComponent(id)}`, signal));
    }
    phase = "retrieve asset";
    const asset = job.metadata?.assetIds?.[0];
    if (!asset) throw new AiError("invalid_output", "Scenario generated no asset");
    // Use a signed CDN URL, not API auth, for the binary. WebP keeps the map response smaller.
    const { url } = await request(`/assets/${encodeURIComponent(asset)}/download` + query, signal, { targetFormat: isMap ? "webp" : "png" });
    if (!url) throw new AiError("invalid_output", "Scenario returned no download URL");
    phase = "download image";
    let bytes: Buffer;
    try {
      bytes = await downloadImage(url, signal);
    } catch (error) {
      if (signal.aborted || (error instanceof AiError && error.code === "invalid_output")) throw error;
      // A transformed CDN URL may be temporarily unavailable. Retrieve the
      // original asset URL, rather than generating (and charging for) it again.
      console.warn("[scenario] transformed download failed; retrieving existing asset");
      phase = "retrieve original asset";
      const original = await request(`/assets/${encodeURIComponent(asset)}` + query, signal);
      if (!original.asset?.url) throw new AiError("invalid_output", "Scenario returned no original asset URL");
      phase = "download original image";
      bytes = await downloadImage(original.asset.url, signal);
    }
    // The existing API returns base64 in JSON; stay within Vercel's response limit.
    phase = "validate response size";
    if (bytes.length > 3_100_000) throw new AiError("invalid_output", "Generated image exceeds the server response limit; use 2K");
    return bytes;
  } catch (error) {
    console.warn("[scenario] generation failed", phase, error instanceof AiError ? error.code : signal.aborted ? "timeout" : "network_or_parse");
    if (error instanceof AiError) throw error;
    if (signal.aborted) throw new AiError("timeout", "Scenario generation took too long");
    throw new AiError("failed", "Could not reach Scenario");
  }
}
export const scenarioProvider: ImageProvider = {
  id: "scenario", model: SCENARIO_MODEL,
  generateSprite: ({ image, mime, prompt }) => generateScenario(prompt, "sprite", image.length ? { image, mime } : undefined),
  generateMap: ({ prompt }) => generateScenario(prompt, "map"),
  generateItem: ({ prompt }) => generateScenario(prompt, "item"),
};
