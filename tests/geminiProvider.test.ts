import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { firstImage, geminiError } from "@/lib/ai/server/gemini";

describe("Gemini image provider (no network)", () => {
  it("reads inline image data in either casing", () => {
    const b64 = Buffer.from("png-bytes").toString("base64");
    expect(firstImage({ candidates: [{ content: { parts: [{ text: "hi" }, { inlineData: { mimeType: "image/png", data: b64 } }] } }] }).toString()).toBe("png-bytes");
    expect(firstImage({ candidates: [{ content: { parts: [{ inline_data: { mime_type: "image/png", data: b64 } }] } }] }).toString()).toBe("png-bytes");
  });
  it("fails clearly when no image comes back", () => {
    expect(() => firstImage({ candidates: [] })).toThrow(/no image/);
  });
  it("maps errors: a free-tier quota of 0 is billing, not a retry", () => {
    expect(geminiError(429, '{"error":{"message":"Quota exceeded ... limit: 0"}}').code).toBe("billing");
    expect(geminiError(429, "slow down").code).toBe("rate_limited");
    expect(geminiError(403, "").code).toBe("auth");
    expect(geminiError(400, "safety").code).toBe("refused");
  });
});
