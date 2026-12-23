import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { Account, ContentItem, Publication } from "../lib/types";

// Content Studio con base de datos simulada (sin red).
vi.mock("../lib/supabase", () => ({ supabase: { auth: { signOut: vi.fn() } }, supabaseConfigured: true }));
vi.mock("../lib/auth", () => ({ useAuth: () => ({ session: { user: { email: "thomas@example.com" } }, loading: false }) }));

const acc: Account = { id: "a1", name: "Misterios", handle: "", platform: "tiktok", niche: "", language: "es", audience: "", strategy: "", status: "active", connected: false, createdAt: "2026-12-13T10:00:00Z" };
const base: ContentItem = { id: "c1", accountId: "a1", title: "El faro", stage: 5, status: "in_progress", idea: "Historia del faro", script: "", visualPrompts: [], video: null, createdAt: "2026-12-13T10:00:00Z", updatedAt: "2026-12-13T10:00:00Z" };

const data = vi.hoisted(() => ({
  listAccounts: vi.fn(), listContent: vi.fn(), listPublications: vi.fn(),
  createContent: vi.fn(), updateContent: vi.fn(), sendToReview: vi.fn(), decideContent: vi.fn(),
  archiveContent: vi.fn(), schedulePublication: vi.fn(), cancelPublication: vi.fn(),
  linkPublication: vi.fn(), uploadVideo: vi.fn(), videoUrl: vi.fn(async () => "blob:video"), MAX_VIDEO_MB: 50,
  listAutomationKeys: vi.fn(async (): Promise<unknown[]> => []), createAutomationKey: vi.fn(), deleteAutomationKey: vi.fn(),
}));
vi.mock("../lib/data", () => data);

import App from "../App";
const renderStudio = () => render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={["/studio"]}><App /></MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  data.listAccounts.mockResolvedValue([acc]);
  data.listContent.mockResolvedValue([]);
  data.listPublications.mockResolvedValue([]);
});

describe("Content Studio", () => {
  it("sin cuentas pide crear una primero", async () => {
    data.listAccounts.mockResolvedValue([]);
    renderStudio();
    expect(await screen.findByText("Primero crea una cuenta")).toBeTruthy();
    expect((screen.getByRole("button", { name: /Nueva idea/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("crea una idea y la cuenta en el pipeline", async () => {
    data.createContent.mockResolvedValue(base);
    renderStudio();
    await waitFor(() => expect((screen.getByRole("button", { name: /Nueva idea/ }) as HTMLButtonElement).disabled).toBe(false));
    expect(screen.getByTestId("stage-5").textContent).toBe("0");
    fireEvent.click(screen.getByRole("button", { name: /Nueva idea/ }));
    fireEvent.change(screen.getByPlaceholderText(/faro que nadie/), { target: { value: "El faro" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar idea" }));
    await waitFor(() => expect(data.createContent).toHaveBeenCalledWith("a1", "El faro", ""));
    expect(await screen.findByRole("heading", { name: "El faro" })).toBeTruthy();
    expect(screen.getByTestId("stage-5").textContent).toBe("1");
  });

  it("no deja enviar a revisión sin guardar y envía tras escribir el guion", async () => {
    data.listContent.mockResolvedValue([base]);
    data.updateContent.mockImplementation(async (_i: ContentItem, p: Partial<ContentItem>) => ({ ...base, ...p }));
    data.sendToReview.mockImplementation(async (i: ContentItem) => ({ ...i, status: "in_review", stage: 11 }));
    renderStudio();
    fireEvent.click(await screen.findByRole("button", { name: /El faro/ }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Guion"), { target: { value: "Gancho. Desarrollo. CTA." } });
    expect((within(dialog).getByRole("button", { name: /Enviar a revisión/ }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(within(dialog).getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(data.updateContent).toHaveBeenCalled());
    fireEvent.click(await within(dialog).findByRole("button", { name: /Enviar a revisión/ }));
    expect(await within(dialog).findByText("¿Apruebas esta pieza?")).toBeTruthy();
  });

  it("aprueba y programa; el error del servidor se muestra", async () => {
    const review = { ...base, status: "in_review" as const, script: "x", stage: 11 };
    data.listContent.mockResolvedValue([review]);
    data.decideContent.mockImplementation(async (i: ContentItem, d: string) => ({ ...i, status: d, stage: 12 }));
    data.schedulePublication.mockRejectedValueOnce(new Error("Elige una fecha y hora futuras"));
    const pub: Publication = { id: "p1", accountId: "a1", platform: "tiktok", title: "El faro", status: "scheduled", scheduledAt: "2027-01-10T18:00:00Z", publishedAt: null, contentItemId: "c1", approvalId: "ap1" };
    data.schedulePublication.mockResolvedValueOnce(pub);
    renderStudio();
    fireEvent.click(await screen.findByRole("tab", { name: "Revisión" }));
    fireEvent.click(await screen.findByRole("button", { name: /El faro/ }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Aprobar/ }));
    await waitFor(() => expect(data.decideContent).toHaveBeenCalledWith(expect.objectContaining({ id: "c1" }), "approved", ""));
    const date = await within(dialog).findByLabelText("Fecha y hora");
    fireEvent.change(date, { target: { value: "2027-01-10T19:00" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /Programar$/ }));
    expect(await within(dialog).findByRole("alert")).toHaveProperty("textContent", "Elige una fecha y hora futuras");
    fireEvent.click(within(dialog).getByRole("button", { name: /Programar$/ }));
    expect(await within(dialog).findByText("En el calendario")).toBeTruthy();
    expect((within(dialog).getByRole("button", { name: /Archivar/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("nunca muestra como publicada una pieza solo programada", async () => {
    data.listContent.mockResolvedValue([{ ...base, status: "approved", stage: 12 }]);
    data.listPublications.mockResolvedValue([{ id: "p1", accountId: "a1", platform: "tiktok", title: "El faro", status: "scheduled", scheduledAt: "2027-01-10T18:00:00Z", publishedAt: null, contentItemId: "c1", approvalId: "ap1" }]);
    renderStudio();
    fireEvent.click(await screen.findByRole("tab", { name: "Aprobadas" }));
    fireEvent.click(await screen.findByRole("button", { name: /El faro/ }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/Programada/)).toBeTruthy();
    expect(within(dialog).queryByText(/Publicada/)).toBeNull();
  });

  it("sube el vídeo, lo reproduce y enseña el error si falla", async () => {
    data.listContent.mockResolvedValue([base]);
    data.uploadVideo.mockRejectedValueOnce(new Error("El vídeo supera los 50 MB"));
    data.uploadVideo.mockResolvedValueOnce({ ...base, stage: 9, video: { path: "u/c1/x.mp4", name: "faro.mp4", size: 2097152 } });
    renderStudio();
    fireEvent.click(await screen.findByRole("button", { name: /El faro/ }));
    const dialog = screen.getByRole("dialog");
    const file = new File(["x"], "faro.mp4", { type: "video/mp4" });
    fireEvent.change(within(dialog).getByLabelText("Archivo de vídeo"), { target: { files: [file] } });
    expect((await within(dialog).findByRole("alert")).textContent).toBe("El vídeo supera los 50 MB");
    fireEvent.change(within(dialog).getByLabelText("Archivo de vídeo"), { target: { files: [file] } });
    expect(await within(dialog).findByText(/faro\.mp4 · 2\.0 MB/)).toBeTruthy();
    await waitFor(() => expect(dialog.querySelector("video")?.getAttribute("src")).toBe("blob:video"));
  });

  it("enlaza un vídeo subido a mano sin darlo por publicado", async () => {
    data.listContent.mockResolvedValue([{ ...base, status: "approved", stage: 12 }]);
    const url = "https://www.tiktok.com/@x/video/1";
    data.linkPublication.mockResolvedValue({ id: "p1", accountId: "a1", platform: "tiktok", title: "El faro", status: "approved", scheduledAt: null, publishedAt: null, contentItemId: "c1", approvalId: "ap1", externalUrl: url });
    renderStudio();
    fireEvent.click(await screen.findByRole("tab", { name: "Aprobadas" }));
    fireEvent.click(await screen.findByRole("button", { name: /El faro/ }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/Pega el enlace/), { target: { value: url } });
    fireEvent.click(within(dialog).getByRole("button", { name: /Enlazar vídeo/ }));
    expect(await within(dialog).findByText(/sin confirmar por la red/)).toBeTruthy();
    expect(within(dialog).queryByText(/Publicada/)).toBeNull();
  });
});

describe("Ajustes > Automatización", () => {
  it("crea una clave y la enseña una sola vez", async () => {
    data.createAutomationKey.mockResolvedValue({ key: { id: "k1", name: "n8n", lastUsedAt: null, createdAt: "2026-12-23T10:00:00Z" }, secret: "fce_abc" });
    render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={["/settings"]}><App /></MemoryRouter>);
    fireEvent.click(await screen.findByRole("tab", { name: "Automatización" }));
    fireEvent.click(screen.getByRole("button", { name: "Crear clave" }));
    expect(await screen.findByText("fce_abc")).toBeTruthy();
    expect(screen.getByText(/sin usar todavía/)).toBeTruthy();
  });
});
