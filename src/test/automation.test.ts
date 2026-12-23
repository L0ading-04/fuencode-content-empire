// Lógica de la Edge Function automation (la usan los flujos de n8n).
import { expect, it } from "vitest";
import { isPlatformUrl } from "../lib/platforms";
import { channelMetrics, parseDraft, sha256Hex, videoMetrics, youtubeId, youtubeItem } from "../../supabase/functions/automation/logic";

it("saca el id de los enlaces de YouTube y rechaza el resto", () => {
  for (const u of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3", "https://youtu.be/dQw4w9WgXcQ?si=x", "https://youtube.com/shorts/dQw4w9WgXcQ"]) expect(youtubeId(u)).toBe("dQw4w9WgXcQ");
  for (const u of [null, "hola", "https://evil.com/watch?v=dQw4w9WgXcQ", "https://youtube.com/watch?v=corto"]) expect(youtubeId(u)).toBeNull();
});

it("lee el borrador de Claude aunque venga en un bloque de código", () => {
  expect(parseDraft('```json\n{"title":"T","idea":"I","script":"S","prompts":["a","",3]}\n```')).toEqual({ title: "T", idea: "I", script: "S", prompts: ["a"] });
  expect(() => parseDraft("lo siento")).toThrow(/JSON/);
  expect(() => parseDraft({ title: "T" })).toThrow(/guion/);
});

it("no inventa cifras: lo que YouTube no da queda en null", () => {
  expect(channelMetrics({ statistics: { subscriberCount: "120", viewCount: "9000" } })).toEqual({ followers: 120, views: 9000 });
  expect(channelMetrics({ statistics: { subscriberCount: "0", hiddenSubscriberCount: true, viewCount: "5" } })).toEqual({ followers: null, views: 5 });
  expect(videoMetrics({ statistics: { viewCount: "10" } })).toEqual({ views: 10, likes: null, comments: null });
  expect(youtubeItem({ items: [] })).toBeNull();
});

it("calcula el hash igual que el navegador", async () => {
  expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

it("solo acepta enlaces de la red de la cuenta", () => {
  expect(isPlatformUrl("tiktok", "https://www.tiktok.com/@x/video/1")).toBe(true);
  expect(isPlatformUrl("instagram", "https://www.instagram.com/reel/abc/")).toBe(true);
  expect(isPlatformUrl("youtube", "https://tiktok.com/@x/video/1")).toBe(false);
  expect(isPlatformUrl("youtube", "https://youtube.com.evil.com/watch")).toBe(false);
  expect(isPlatformUrl("tiktok", "javascript:alert(1)")).toBe(false);
});
