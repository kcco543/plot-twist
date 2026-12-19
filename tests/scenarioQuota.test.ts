import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { takeQuota } from "@/lib/ai/server/quota";

const request = () => new Request("https://example.test/api/ai/map");
beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("BETA_IMAGES_PER_DAY", "2");
  vi.stubEnv("BETA_IMAGES_DAILY_LIMIT", "2");
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  vi.stubEnv("SUPABASE_SECRET_KEY", "");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("deployed paid image quota", () => {
  it("does not permit generation without a shared quota store", async () => {
    expect(await takeQuota("map", "tester", request())).toEqual({ok:false,scope:"site",unavailable:true});
  });
  it("fails closed rather than falling back to memory when the RPC fails", async () => {
    vi.stubEnv("SUPABASE_URL", "https://example.test");
    vi.stubEnv("SUPABASE_SECRET_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null,{status:404})));
    expect(await takeQuota("sprite","tester",request())).toEqual({ok:false,scope:"site",unavailable:true});
  });
  it("permits a charged generation when the atomic quota RPC succeeds", async () => {
    vi.stubEnv("SUPABASE_URL", "https://example.test");
    vi.stubEnv("SUPABASE_SECRET_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ok:true})));
    expect(await takeQuota("map","tester",request())).toMatchObject({ok:true});
  });
});
