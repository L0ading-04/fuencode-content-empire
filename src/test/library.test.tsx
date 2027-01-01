import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { Account, ContentItem, Publication } from "../lib/types";

vi.mock("../lib/supabase", () => ({ supabase: { auth: { signOut: vi.fn() } }, supabaseConfigured: true }));
vi.mock("../lib/auth", () => ({ useAuth: () => ({ session: { user: { email: "t@example.com" } }, loading: false }) }));
const data = vi.hoisted(() => ({
  listAccounts: vi.fn(), listContent: vi.fn(), listPublications: vi.fn(), approveVideo: vi.fn(), decideContent: vi.fn(), reschedule: vi.fn(),
  schedulePublication: vi.fn(), publishNow: vi.fn(), linkPublication: vi.fn(), cancelPublication: vi.fn(), sendToReview: vi.fn(), createContent: vi.fn(), uploadVideo: vi.fn(),
  latestApproval: vi.fn(async () => ({ note: "Otra voz" })), videoUrl: vi.fn(async () => "blob:v"), MAX_VIDEO_MB: 50,
}));
vi.mock("../lib/data", () => data);
import App from "../App";
import { buildEntries, dayTaken, inFolder, nextSlot, panelUrl, sortFolders, toLocalInput } from "../lib/library";

const acc = (id: string, name: string, createdAt = "2026-12-01T00:00:00Z"): Account => ({ id, name, handle: "", platform: "youtube", niche: "", language: "es", audience: "", strategy: "", status: "draft", connected: false, createdAt });
const item = (id: string, accountId: string, status: ContentItem["status"], extra: Partial<ContentItem> = {}): ContentItem => ({ id, accountId, title: `Vídeo ${id}`, stage: 11, status, idea: "", script: "", visualPrompts: [], video: { path: "u/v.mp4", name: "v.mp4", size: 1 }, panel: null, description: "", createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-10T00:00:00Z", ...extra });
const pub = (id: string, contentItemId: string | null, status: Publication["status"], extra: Partial<Publication> = {}): Publication => ({ id, accountId: "a", platform: "youtube", title: `Pub ${id}`, status, scheduledAt: "2026-12-24T18:00:00Z", publishedAt: null, contentItemId, approvalId: "p", ...extra });
const NOW = Date.parse("2026-12-24T12:00:00Z");
const states = (i: ContentItem[], p: Publication[]) => buildEntries(i, p, NOW).map((e) => [e.title, e.state, e.problem]);

describe("carpetas", () => {
  it("coloca cada pieza una sola vez y en su estado", () => {
    expect(states([item("1", "a", "in_review"), item("2", "a", "rejected"), item("3", "a", "approved"), item("4", "a", "approved"), item("5", "a", "approved", { video: null })], [pub("p3", "3", "scheduled")])).toEqual([
      ["Pub p3", "scheduled", null], ["Vídeo 1", "review", null], ["Vídeo 2", "draft", "Rechazado"], ["Vídeo 4", "scheduled", "Sin hora: elige cuándo sale"], ["Vídeo 5", "draft", "Guion aprobado, falta el vídeo"],
    ]);
  });
  it("avisa de fallos y horas pasadas, y no de retrasos de menos de 2 horas", () => {
    expect(states([], [pub("x", null, "failed", { error: "Cuota agotada" }), pub("y", null, "scheduled", { scheduledAt: "2026-12-24T09:59:00Z" }), pub("z", null, "scheduled", { scheduledAt: "2026-12-24T10:30:00Z" })]).map((s) => s[2])).toEqual(["Cuota agotada", "Hora pasada: elige otra", null]);
  });
  it("lo manual y lo semiautomático esperan a Thomas; lo ya confirmado sigue las reglas del automático", () => {
    const late = { scheduledAt: "2026-12-24T09:00:00Z" };
    expect(states([], [pub("m", null, "scheduled", { ...late, mode: "manual" }), pub("s", null, "scheduled", { ...late, mode: "semi" }), pub("c", null, "scheduled", { ...late, mode: "semi", confirmedAt: late.scheduledAt }), pub("f", null, "scheduled", { mode: "manual" })]).map((x) => x[2]))
      .toEqual(["Te toca subirlo", "Espera tu toque para salir", "Hora pasada: elige otra", null]);
  });
  it("una pieza devuelta a revisión no sigue en la cola", () => {
    expect(states([item("1", "a", "in_review")], [pub("p", "1", "scheduled")])).toEqual([["Vídeo 1", "review", null]]);
  });
  it("ordena primero lo que hay que aprobar", () => {
    const e = buildEntries([item("1", "c", "in_review"), item("2", "b", "in_progress")], [], NOW);
    expect(sortFolders([acc("a", "A"), acc("b", "B"), acc("c", "C")], e).map((x) => x.id)).toEqual(["c", "b", "a"]);
    expect(inFolder(e, "review", "b")).toEqual([]);
  });
  it("propone un vídeo cada dos días por cuenta, a las 18:00, sin que cuenten los de otras", () => {
    const now = new Date(2026, 11, 9, 17, 45); // ya sin margen para hoy
    const taken = pub("p", null, "scheduled", { scheduledAt: new Date(2026, 11, 11, 18).toISOString() });
    expect(nextSlot([], "a", now)).toEqual(new Date(2026, 11, 10, 18));
    expect(nextSlot([taken], "a", now)).toEqual(new Date(2026, 11, 13, 18));
    expect(nextSlot([taken], "otra", now)).toEqual(new Date(2026, 11, 10, 18));
    expect(nextSlot([{ ...taken, status: "failed" }], "a", now)).toEqual(new Date(2026, 11, 10, 18));
    expect(nextSlot([], "a", new Date(2026, 11, 9, 9))).toEqual(new Date(2026, 11, 9, 18));
  });
  it("con el mes acabando coloca los vídeos en el siguiente, alrededor de los que ya hay", () => {
    expect(nextSlot([], "a", new Date(2026, 11, 24, 9))).toEqual(new Date(2026, 11, 24, 18));
    const now = new Date(2026, 11, 25, 20), pubs = [pub("fijo", null, "scheduled", { scheduledAt: new Date(2027, 0, 6, 18).toISOString() })];
    for (let i = 0; i < 4; i++) pubs.push(pub(`p${i}`, null, "scheduled", { scheduledAt: nextSlot(pubs, "a", now).toISOString() }));
    expect(pubs.slice(1).map((p) => toLocalInput(new Date(p.scheduledAt!)))).toEqual(["2027-01-01T18:00", "2027-01-03T18:00", "2027-01-08T18:00", "2027-01-10T18:00"]);
  });
  it("no deja dos vídeos de YouTube el mismo día de Madrid", () => {
    const yt = acc("a", "A"), at = (s: string) => new Date(s), p = [pub("p", null, "scheduled", { scheduledAt: "2026-12-24T22:30:00Z" })];
    expect(dayTaken(p, yt, at("2026-12-24T09:00:00Z"))).toBe(true);
    expect(dayTaken(p, yt, at("2026-12-24T23:30:00Z"))).toBe(false);
    expect(dayTaken(p, yt, at("2026-12-24T09:00:00Z"), "p")).toBe(false);
    expect(dayTaken([{ ...p[0], status: "failed" }], yt, at("2026-12-24T09:00:00Z"))).toBe(false);
    expect(dayTaken(p, { ...yt, id: "b" }, at("2026-12-24T09:00:00Z"))).toBe(false);
  });
  it("lo que se está enviando no se marca como pasado ni desaparece", () => {
    const e = buildEntries([item("1", "a", "in_progress")], [pub("p", "1", "scheduled", { scheduledAt: "2026-12-24T09:00:00Z", claimedAt: "2026-12-24T09:01:00Z" })], NOW);
    expect(e[0]).toMatchObject({ state: "scheduled", sending: true, problem: null });
  });
  it("solo usa la copia del panel dentro del panel", () => {
    expect(panelUrl("dios.mp4")).toBeNull();
    window.history.pushState({}, "", "/os/empire/index.html");
    expect(panelUrl("dios.mp4")).toBe("/os/videos/dios.mp4");
    window.history.pushState({}, "", "/");
  });
});

describe("aprobar desde la carpeta", () => {
  const renderAt = (p: string) => render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={[p]}><App /></MemoryRouter>);
  beforeEach(() => {
    vi.clearAllMocks();
    data.listAccounts.mockResolvedValue([acc("a", "Dios"), acc("b", "Vacía")]);
    data.listContent.mockResolvedValue([item("1", "a", "in_review", { updatedAt: "2026-12-11T00:00:00Z" }), item("2", "a", "in_review")]);
    data.listPublications.mockResolvedValue([]);
  });
  afterEach(() => vi.useRealTimers());

  it("al entrar se ve qué carpeta tiene algo por aprobar", async () => {
    renderAt("/");
    expect(await screen.findByRole("link", { name: "Dios: 2 por aprobar" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Vacía: nada por aprobar" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /^Por aprobar/ })).toBeTruthy();
  });
  it("en el inicio se ven los vídeos y se aprueban sin entrar en la carpeta", async () => {
    renderAt("/");
    fireEvent.click(await screen.findByRole("button", { name: /Vídeo 1/ }));
    fireEvent.click(screen.getByRole("button", { name: "Aprobar y programar" }));
    await waitFor(() => expect(data.approveVideo).toHaveBeenCalled());
  });
  it("sin nada pendiente lo dice y enseña los próximos en salir, por fecha", async () => {
    const at = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();
    data.listContent.mockResolvedValue([item("1", "a", "approved"), item("2", "b", "approved")]);
    data.listPublications.mockResolvedValue([pub("tarde", "1", "scheduled", { scheduledAt: at(9) }), pub("pronto", "2", "scheduled", { accountId: "b", scheduledAt: at(2) })]);
    renderAt("/");
    expect(await screen.findByText("No tienes vídeos por aprobar")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^Pub/ }).map((b) => b.textContent!.replace(/^youtube/, "").slice(0, 10))).toEqual(["Pub pronto", "Pub tardeD"]);
  });
  it("aprueba con título, descripción y hora, y pasa al siguiente", async () => {
    data.approveVideo.mockImplementation(async () => { data.listContent.mockResolvedValue([item("2", "a", "in_review")]); });
    renderAt("/carpeta/a");
    fireEvent.click(await screen.findByRole("button", { name: /Vídeo 1/ }));
    fireEvent.change(screen.getByLabelText("Descripción"), { target: { value: "Hola" } });
    fireEvent.click(screen.getByRole("button", { name: "Aprobar y programar" }));
    await waitFor(() => expect(data.approveVideo).toHaveBeenCalledWith(expect.objectContaining({ id: "1" }), expect.objectContaining({ id: "a" }), expect.objectContaining({ title: "Vídeo 1", description: "Hola" })));
    expect(await within(screen.getByRole("dialog")).findByRole("heading", { name: "Vídeo 2" })).toBeTruthy();
  });
  it("si aprobar falla, el vídeo sigue abierto con el motivo", async () => {
    data.approveVideo.mockRejectedValue(new Error("Elige una fecha y hora futuras"));
    renderAt("/por-aprobar");
    fireEvent.click(await screen.findByRole("button", { name: /Vídeo 1/ }));
    fireEvent.click(screen.getByRole("button", { name: "Aprobar y programar" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Elige una fecha y hora futuras");
  });
  it.each(["", "Otra voz"])("rechaza con o sin motivo (%j)", async (why) => {
    renderAt("/por-aprobar");
    fireEvent.click(await screen.findByRole("button", { name: /Vídeo 1/ }));
    fireEvent.click(screen.getByRole("button", { name: "Rechazar" }));
    expect(data.decideContent).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/Por qué lo rechazas/), { target: { value: why } });
    fireEvent.click(screen.getByRole("button", { name: "Rechazar" }));
    await waitFor(() => expect(data.decideContent).toHaveBeenCalledWith(expect.objectContaining({ id: "1" }), "rejected", why));
  });
  it("el calendario se abre en el mes de lo programado y deja cambiar la fecha", async () => {
    const d = new Date(); d.setMonth(d.getMonth() + 2, 10); d.setHours(18, 0, 0, 0);
    data.listContent.mockResolvedValue([item("1", "a", "approved")]);
    data.listPublications.mockResolvedValue([pub("p", "1", "scheduled", { scheduledAt: d.toISOString() })]);
    renderAt("/calendar");
    fireEvent.click(await screen.findByRole("button", { name: "Pub p, Programada" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(data.reschedule).toHaveBeenCalled());
  });
  it("avisa y bloquea si el día ya está ocupado", async () => {
    const d = new Date(Date.now() + 5 * 86_400_000); d.setHours(12, 0, 0, 0);
    data.listPublications.mockResolvedValue([pub("p", null, "scheduled", { scheduledAt: d.toISOString() })]);
    renderAt("/por-aprobar");
    fireEvent.click(await screen.findByRole("button", { name: /Vídeo 1/ }));
    const ok = screen.getByRole("button", { name: "Aprobar y programar" }) as HTMLButtonElement;
    expect(ok.disabled).toBe(false);
    fireEvent.change(screen.getByLabelText(/Se publica el/), { target: { value: toLocalInput(d) } });
    expect(ok.disabled).toBe(true);
    expect(screen.getByText(/Ya hay un vídeo de esta cuenta ese día/)).toBeTruthy();
  });
  it("un vídeo que se está enviando no se puede mover, y el privado se dice", async () => {
    data.listAccounts.mockResolvedValue([{ ...acc("a", "Dios"), connected: true, publishPrivacy: "private" }]);
    data.listContent.mockResolvedValue([item("1", "a", "approved"), item("2", "a", "approved")]);
    data.listPublications.mockResolvedValue([pub("p", "1", "scheduled", { claimedAt: new Date().toISOString() }), pub("q", "2", "published", { publishedAt: "2026-12-20T18:00:00Z" })]);
    renderAt("/programados");
    fireEvent.click(await screen.findByRole("button", { name: /Enviándose ahora/ }));
    expect(screen.queryByRole("button", { name: /Guardar cambios|Quitar de la cola|Editar/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    fireEvent.click(screen.getAllByRole("link", { name: "Publicados" })[0]);
    expect(await screen.findByText("Publicado en privado")).toBeTruthy();
  });
  it("una publicación fallida enseña el motivo y se puede reprogramar", async () => {
    data.listContent.mockResolvedValue([item("1", "a", "approved")]);
    data.listPublications.mockResolvedValue([pub("p", "1", "failed", { error: "Cuota agotada" })]);
    renderAt("/programados");
    fireEvent.click(await screen.findByRole("button", { name: /Cuota agotada/ }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(data.reschedule).toHaveBeenCalled());
  });
  it("al aprobar se elige cómo sale, y por defecto es automático", async () => {
    renderAt("/por-aprobar");
    fireEvent.click(await screen.findByRole("button", { name: /Vídeo 1/ }));
    expect(screen.getByRole("tab", { name: "Automático" }).getAttribute("aria-selected")).toBe("true");
    fireEvent.click(screen.getByRole("tab", { name: "Semiautomático" }));
    fireEvent.click(screen.getByRole("button", { name: "Aprobar y programar" }));
    await waitFor(() => expect(data.approveVideo).toHaveBeenCalledWith(expect.anything(), expect.anything(), expect.objectContaining({ mode: "semi" })));
  });
  it("el semiautomático se publica con un toque, solo si la cuenta está conectada", async () => {
    data.listContent.mockResolvedValue([item("1", "a", "approved")]);
    data.listPublications.mockResolvedValue([pub("p", "1", "scheduled", { mode: "semi", scheduledAt: "2026-12-20T18:00:00Z" })]);
    const first = renderAt("/programados");
    fireEvent.click(await screen.findByRole("button", { name: /Espera tu toque/ }));
    expect((screen.getByRole("button", { name: "Publicar ahora" }) as HTMLButtonElement).disabled).toBe(true);
    first.unmount();
    data.listAccounts.mockResolvedValue([{ ...acc("a", "Dios"), connected: true, publishPrivacy: "public" }]);
    renderAt("/programados");
    fireEvent.click(await screen.findByRole("button", { name: /Espera tu toque/ }));
    fireEvent.click(screen.getByRole("button", { name: "Publicar ahora" }));
    await waitFor(() => expect(data.publishNow).toHaveBeenCalledWith(expect.objectContaining({ id: "p" }), expect.objectContaining({ id: "a" })));
  });
  it("el manual ofrece descargar el vídeo y guardar el enlace", async () => {
    data.listContent.mockResolvedValue([item("1", "a", "approved")]);
    data.listPublications.mockResolvedValue([pub("p", "1", "scheduled", { mode: "manual", scheduledAt: "2026-12-20T18:00:00Z" })]);
    renderAt("/programados");
    fireEvent.click(await screen.findByRole("button", { name: /Te toca subirlo/ }));
    expect(screen.queryByRole("button", { name: "Publicar ahora" })).toBeNull();
    expect(await screen.findByRole("link", { name: "Descargar el vídeo" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Pega el enlace/), { target: { value: "https://youtu.be/2a4Wr8UsHfc" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar enlace" }));
    await waitFor(() => expect(data.linkPublication).toHaveBeenCalledWith(expect.objectContaining({ id: "1" }), expect.anything(), expect.objectContaining({ id: "p" }), "https://youtu.be/2a4Wr8UsHfc"));
  });
});
