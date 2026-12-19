import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { aiStatus } from "@/lib/ai/server/config";
import { structuredCall, resetDedupe } from "@/lib/ai/server/claude";
import { resetUsageForTests, setMode, snapshot } from "@/lib/ai/server/usage";

const request = () => structuredCall({ feature: "talk", system: "Stay in character", user: "Hello", schema: z.object({ answer: z.string() }), effort: "low" });
const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubEnv("TEXT_PROVIDER", "gemini");
  vi.stubEnv("GEMINI_API_KEY", "fake-key-only");
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  resetDedupe(); resetUsageForTests();
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const reply = (text: string) => Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text }] } }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50 } });

describe("Gemini text provider", () => {
  it("recognizes a Gemini key without an Anthropic key", () => {
    expect(aiStatus().text).toBe(true);
    expect(aiStatus().image).toBe(false);
  });
  it("routes structured requests to Gemini, validates JSON and meters tokens", async () => {
    fetchMock.mockResolvedValue(reply('{"answer":"Hi!"}'));
    expect(await request()).toEqual({ answer: "Hi!" });
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toContain("generativelanguage.googleapis.com");
    expect(url).not.toContain("fake-key-only");
    expect(opts.headers["x-goog-api-key"]).toBe("fake-key-only");
    expect(JSON.parse(opts.body).generationConfig.responseMimeType).toBe("application/json");
    expect(snapshot().totals.talk).toMatchObject({ requests: 1, ok: 1, inputTokens: 100, outputTokens: 50 });
  });
  it("rejects invalid model output", async () => {
    fetchMock.mockResolvedValue(reply('{"wrong":true}'));
    await expect(request()).rejects.toMatchObject({ code: "invalid_output" });
  });
  it("preserves offline mode and never calls the provider", async () => {
    setMode("offline");
    await expect(request()).rejects.toMatchObject({ code: "ai_off" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("surfaces provider quota errors", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 429 }));
    await expect(request()).rejects.toMatchObject({ code: "rate_limited" });
  });
});
