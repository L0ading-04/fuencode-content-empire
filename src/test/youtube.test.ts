import { afterEach, describe, expect, it, vi } from "vitest";
import { videoBody } from "../../supabase/functions/publisher/logic";
import * as yt from "../../supabase/functions/publisher/youtube";

const client = { id: "id", secret: "s" };
const reply = (body: unknown, init: ResponseInit = {}) => new Response(JSON.stringify(body), init);
const mock = (...r: Response[]) => { const f = vi.fn(); r.forEach((x) => f.mockResolvedValueOnce(x)); vi.stubGlobal("fetch", f); return f; };
afterEach(() => vi.unstubAllGlobals());

describe("YouTube directo", () => {
  it("solo acepta un state propio, sin tocar y sin caducar", async () => {
    const s = await yt.makeState("cuenta", "clave", 1000);
    expect(await yt.readState(s, "clave", 2000)).toBe("cuenta");
    expect(await yt.readState(s, "otra", 2000)).toBeNull();
    expect(await yt.readState(s.replace("cuenta", "ajena"), "clave", 2000)).toBeNull();
    expect(await yt.readState(s, "clave", 1001 + yt.STATE_MS)).toBeNull();
    expect(await yt.readState("", "clave", 0)).toBeNull();
  });

  it("pide un permiso duradero", () => {
    const u = new URL(yt.consentUrl(client, "https://x/publisher", "st"));
    expect(u.searchParams.get("access_type")).toBe("offline");
    expect(u.searchParams.get("scope")).toContain("youtube.upload");
    expect(u.href).not.toContain("secret");
  });

  it("rechaza permisos incompletos o caducados", async () => {
    mock(reply({ access_token: "a", refresh_token: "r", scope: "https://www.googleapis.com/auth/youtube.upload" }));
    await expect(yt.exchange(client, "u", "c")).rejects.toThrow("dos casillas");
    mock(reply({ error: "invalid_grant" }, { status: 400 }));
    await expect(yt.refresh(client, "r")).rejects.toThrow("volver a conectar");
  });

  it("sube en dos pasos con la privacidad pedida y declara la IA", async () => {
    const f = mock(reply({}, { headers: { location: "https://subida" } }), reply({ id: "abcdefghi_1" }));
    const body = videoBody({ title: "T <b>", description: "D", privacy: "public", category: "28" });
    const file = new Blob(["vídeo"]);
    expect(await yt.sendFile(await yt.startUpload("tok", body, file.size), file)).toBe("abcdefghi_1");
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({
      snippet: { title: "T b", description: "D", categoryId: "28" },
      status: { privacyStatus: "public", selfDeclaredMadeForKids: false, containsSyntheticMedia: true },
    });
    expect(f.mock.calls[1][0]).toBe("https://subida");
  });

  it("explica por qué YouTube no acepta los datos", async () => {
    mock(reply({ error: { message: "quotaExceeded" } }, { status: 403 }));
    await expect(yt.startUpload("t", videoBody({ title: "T", description: "", privacy: "private", category: "27" }), 1)).rejects.toThrow("quotaExceeded");
  });

  it("solo da por publicado lo procesado con la privacidad pedida", () => {
    const o = (uploadStatus: string, privacyStatus = "public", age = 1) => yt.videoOutcome({ uploadStatus, privacyStatus }, "public", age, 100);
    expect(o("processed").kind).toBe("published");
    expect(o("processed", "private")).toMatchObject({ kind: "failed", error: expect.stringContaining("private") });
    expect(o("uploaded").kind).toBe("wait");
    expect(o("uploaded", "public", 101).kind).toBe("failed");
    expect(o("rejected").kind).toBe("failed");
    expect(yt.videoOutcome(null, "public", 1, 100).kind).toBe("wait");
  });
});
