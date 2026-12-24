import { describe, expect, it } from "vitest";
import { clean, lost, outcome, postInput, sameDay, youtubeId } from "../../supabase/functions/publisher/logic";

const now = Date.parse("2026-12-24T16:00:00Z");
const ago = (min: number) => new Date(now - min * 60_000).toISOString();
const post = (o = {}) => ({ status: "sending", sentAt: null, externalLink: null, error: null, ...o });

describe("publicador", () => {
  it("limpia el texto que YouTube rechaza", () => {
    expect(clean(" a <b> c ", 100)).toBe("a b c");
    expect([...clean("😀".repeat(120), 100)]).toHaveLength(100);
    expect(clean(undefined, 5)).toBe("");
  });

  it("lee el id de los enlaces de YouTube", () => {
    for (const u of ["https://www.youtube.com/watch?v=abcdefghi_1", "https://youtube.com/shorts/abcdefghi_1?feature=x", "https://youtu.be/abcdefghi_1"]) expect(youtubeId(u)).toBe("abcdefghi_1");
    expect(youtubeId("https://evil.com/watch?v=abcdefghi_1")).toBeNull();
    expect(youtubeId(null)).toBeNull();
  });

  it("envía la privacidad de la cuenta y declara el uso de IA", () => {
    const i = postInput({ title: "T", description: "D", channelId: "c", assetId: "a", privacy: "private", category: "28" });
    expect(i.metadata.youtube).toMatchObject({ privacy: "private", isAiGenerated: true, categoryId: "28", type: "short" });
  });

  it("solo da por publicado lo que Buffer confirma", () => {
    expect(outcome(post(), "p", ago(5), now).kind).toBe("wait");
    expect(outcome(post(), "p", ago(121), now).kind).toBe("failed");
    expect(outcome(post({ status: "error", error: { message: "x" } }), "p", ago(1), now)).toEqual({ kind: "failed", error: "YouTube no lo aceptó: x" });
    expect(outcome(post({ status: "sent" }), "p", ago(5), now).kind).toBe("wait");
    expect(outcome(post({ status: "sent" }), "p", ago(31), now)).toMatchObject({ kind: "published", id: "p", url: null });
    expect(outcome(post({ status: "sent", sentAt: ago(1), externalLink: "https://youtu.be/abcdefghi_1" }), "p", ago(5), now)).toEqual({ kind: "published", id: "abcdefghi_1", url: "https://youtu.be/abcdefghi_1", at: ago(1) });
  });

  it("detecta envíos cortados y cuenta el día en hora de Madrid", () => {
    expect(lost(ago(14), now)).toBe(false);
    expect(lost(ago(16), now)).toBe(true);
    expect(sameDay("2026-12-24T22:30:00Z", "2026-12-24T23:30:00Z")).toBe(false);
    expect(sameDay("2026-12-24T23:30:00Z", "2026-12-25T10:00:00Z")).toBe(true);
  });
});
