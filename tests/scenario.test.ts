import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generateScenario } from "@/lib/ai/server/scenario";
import { characterPrompt } from "@/lib/ai/stylePrompts";
const mock = vi.fn();
beforeEach(() => {
  vi.stubEnv("SCENARIO_API_KEY", "test-key");
  vi.stubEnv("SCENARIO_API_SECRET", "test-secret");
  vi.stubEnv("SCENARIO_STYLE_ASSET_ID", "");
  vi.stubEnv("SCENARIO_MAP_RESOLUTION", "2K");
  vi.stubGlobal("fetch", mock); mock.mockReset();
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const job = () => Response.json({job:{jobId:"job_1",status:"success",metadata:{assetIds:["asset_1"]}}});
const download = () => Response.json({url:"https://cdn.cloud.scenario.com/assets-transform/asset_1"});
describe("Scenario integration (mocked, no credits)", () => {
  it("submits a 2K map and downloads only from the signed CDN without credentials", async () => {
    mock.mockResolvedValueOnce(job()).mockResolvedValueOnce(download()).mockResolvedValueOnce(new Response("test"));
    expect((await generateScenario("a village","map")).toString()).toBe("test");
    const [url, req] = mock.mock.calls[0];
    expect(url).toContain("/generate/custom/");
    expect(JSON.parse(req.body)).toMatchObject({prompt:"a village",aspectRatio:"3:2",resolution:"2K",background:"opaque",numOutputs:1});
    expect(req.headers.Authorization).toBe("Basic " + Buffer.from("test-key:test-secret").toString("base64"));
    expect(mock.mock.calls[2][1].headers).toBeUndefined();
  });
  it("uploads optional reference and requests alpha transparency", async () => {
    mock.mockResolvedValueOnce(Response.json({asset:{id:"asset_ref"}})).mockResolvedValueOnce(job()).mockResolvedValueOnce(download()).mockResolvedValueOnce(new Response("test"));
    await generateScenario("merchant","sprite",{image:Buffer.from("image"),mime:"image/png"});
    expect(JSON.parse(mock.mock.calls[1][1].body)).toMatchObject({aspectRatio:"1:1",background:"transparent",referenceImages:["asset_ref"]});
  });
  it("rejects an unexpected download host", async () => {
    mock.mockResolvedValueOnce(job()).mockResolvedValueOnce(Response.json({url:"https://example.com/secret"}));
    await expect(generateScenario("map","map")).rejects.toMatchObject({code:"invalid_output"});
    expect(mock).toHaveBeenCalledTimes(2);
  });
  it("follows same-CDN redirects without forwarding authorization", async () => {
    mock.mockResolvedValueOnce(job()).mockResolvedValueOnce(download())
      .mockResolvedValueOnce(new Response(null, {status:302,headers:{location:"https://cdn.cloud.scenario.com/assets/final"}}))
      .mockResolvedValueOnce(new Response("image"));
    expect((await generateScenario("map","map")).toString()).toBe("image");
    expect(mock.mock.calls[3][1].headers).toBeUndefined();
  });
  it("rejects redirects outside the documented CDN", async () => {
    mock.mockResolvedValueOnce(job()).mockResolvedValueOnce(download())
      .mockResolvedValueOnce(new Response(null,{status:302,headers:{location:"https://example.com/"}}));
    await expect(generateScenario("map","map")).rejects.toMatchObject({code:"invalid_output"});
    expect(mock).toHaveBeenCalledTimes(3);
  });
  it("recovers the same asset after CDN network failure without generating again", async () => {
    mock.mockResolvedValueOnce(job()).mockResolvedValueOnce(download())
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(Response.json({asset:{url:"https://cdn.cloud.scenario.com/assets/original"}}))
      .mockResolvedValueOnce(new Response("image"));
    expect((await generateScenario("avatar","sprite")).toString()).toBe("image");
    expect(mock.mock.calls[3][0]).toContain("/assets/asset_1");
    expect(mock.mock.calls.filter(([url])=>String(url).includes("/generate/"))).toHaveLength(1);
  });
  it("does not call the API without credentials", async () => {
    vi.stubEnv("SCENARIO_API_SECRET","");
    await expect(generateScenario("map","map")).rejects.toMatchObject({code:"not_configured"});
    expect(mock).not.toHaveBeenCalled();
  });
  it("prompts for a consistent camera, actual transparency and character details", () => {
    const prompt = characterPrompt({appearance:"蓝色长发",world:"ancient-china"});
    expect(prompt).toContain("55 degrees");
    expect(prompt).toContain("transparent alpha");
    expect(prompt).toContain("蓝色长发");
    expect(prompt).toContain("moon gates");
  });
});
