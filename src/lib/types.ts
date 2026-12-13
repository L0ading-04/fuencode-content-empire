import type { PlatformId } from "./platforms";
import type { AgentRole } from "./agents";

// Modelo de dominio. Se materializa como tablas Supabase en la Fase 3.
export type AccountStatus = "draft" | "active" | "paused";

export interface Account {
  id: string;
  name: string;
  handle: string;
  platform: PlatformId;
  niche: string;
  language: string;
  audience: string;
  strategy: string;
  status: AccountStatus;
  connected: boolean;
  createdAt: string;
}

export type TaskStatus = "queued" | "running" | "needs_human" | "done" | "failed";

export interface AgentTask {
  id: string;
  accountId: string;
  role: AgentRole;
  title: string;
  status: TaskStatus;
  startedAt: string | null;
  finishedAt: string | null;
  costUsd: number;
}

export type PublicationStatus = "draft" | "pending_approval" | "approved" | "scheduled" | "published" | "failed";

export interface Publication {
  id: string;
  accountId: string;
  platform: PlatformId;
  title: string;
  status: PublicationStatus;
  scheduledAt: string | null;
  /** Solo se rellena cuando la API de la plataforma confirma la publicación. */
  publishedAt: string | null;
}

/** Campos editables de una cuenta (formulario crear/configurar). */
export interface AccountInput {
  name: string;
  handle: string;
  platform: PlatformId;
  niche: string;
  language: string;
  audience: string;
  strategy: string;
  status: AccountStatus;
}

export const emptyAccountInput = (): AccountInput => ({
  name: "", handle: "", platform: "instagram", niche: "", language: "es", audience: "", strategy: "", status: "draft",
});
