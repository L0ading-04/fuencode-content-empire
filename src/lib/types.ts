import type { PlatformId } from "./platforms";
import type { AgentRole } from "./agents";

// Modelo de dominio. Se materializa como tablas Supabase en la Fase 3.
export type PublishPrivacy = "private" | "unlisted" | "public";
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
  /** Quién ve lo que publica el servidor. La decide el publicador, no el formulario. */
  publishPrivacy?: PublishPrivacy;
  createdAt: string;
}

export type TaskStatus = "queued" | "running" | "needs_human" | "done" | "failed";

export interface AgentTask {
  id: string;
  accountId: string;
  agentId: string | null;
  error: string | null;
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
  contentItemId: string | null;
  approvalId: string | null;
  /** Enlace pegado a mano tras subir el vídeo a la red. */
  externalUrl?: string | null;
  /** Motivo legible si la red rechazó la publicación. */
  error?: string | null;
  /** El publicador la está enviando: mientras tanto no se puede mover ni retirar. */
  claimedAt?: string | null;
  /** Privacidad con la que salió; si falta, vale la de la cuenta. */
  privacy?: PublishPrivacy | null;
  /** Cómo sale; si falta, automático. */
  mode?: PublishMode;
  /** Cuándo pulsó Thomas «Publicar ahora» en un envío semiautomático. */
  confirmedAt?: string | null;
}

/** auto: solo, en su fecha. semi: cuando Thomas lo confirma. manual: lo sube él. */
export type PublishMode = "auto" | "semi" | "manual";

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

export interface Agent {
  id: string;
  accountId: string | null;
  role: string;
  name: string;
  model: string;
  active: boolean;
  budgetDailyUsd: number;
  budgetMonthlyUsd: number;
  notes: { at: string; note: string }[];
}

export interface AgentMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  costUsd: number;
  createdAt: string;
}

export interface AgentReply {
  reply: string;
  costUsd: number;
  inputTokens: number;
  outputTokens: number;
  model: string;
  actions: string[];
}

export interface AgentSpend { todayUsd: number; monthUsd: number }

export type ContentStatus = "in_progress" | "in_review" | "approved" | "rejected" | "archived";

/** Pieza de contenido que recorre las 12 etapas del pipeline. */
export interface ContentItem {
  id: string;
  accountId: string;
  title: string;
  stage: number; // 1-12
  status: ContentStatus;
  idea: string;
  script: string;
  visualPrompts: string[];
  /** Vídeo montado, guardado en el bucket privado `videos`. */
  video: ContentVideo | null;
  /** Copia servida por el panel de la VPS (/os/videos/): se sube al almacén al aprobar. */
  panel?: PanelVideo | null;
  /** Texto que acompaña al vídeo en la red. */
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PanelVideo { file: string; poster: string | null }
export interface ContentVideo { path: string; name: string; size: number }

/** Clave con la que n8n entra en la app. El valor solo se ve al crearla. */
export interface AutomationKey { id: string; name: string; lastUsedAt: string | null; createdAt: string }

export type ContentPatch = Partial<Pick<ContentItem, "title" | "stage" | "idea" | "script" | "visualPrompts">>;

export interface Approval {
  id: string;
  contentItemId: string;
  decision: "approved" | "rejected";
  note: string;
  decidedAt: string;
}

export type CostCategory = "ai" | "voice" | "video" | "infrastructure" | "tool" | "other";

export interface Cost {
  id: string;
  accountId: string | null;
  /** Si viene de una tarea de agente, el coste se registró automáticamente. */
  agentTaskId: string | null;
  category: CostCategory;
  description: string;
  amountUsd: number;
  occurredOn: string; // YYYY-MM-DD
}

export interface Revenue {
  id: string;
  accountId: string;
  source: string;
  amountUsd: number;
  occurredOn: string;
}

export interface MetricSnapshot {
  id: string;
  accountId: string;
  capturedOn: string;
  source: string; // "manual" o la API de origen
  followers: number | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
}

export interface AuditEntry {
  id: number;
  accountId: string | null;
  actor: string;
  action: string;
  details: Record<string, unknown>;
  createdAt: string;
}

/** Propuesta del asistente de cuentas. No existe hasta que Thomas la confirma. */
export interface AccountProposal {
  name: string;
  handle: string;
  platform: PlatformId;
  niche: string;
  audience: string;
  strategy: string;
  why: string;
}

/** Rendimiento de un vídeo publicado (última foto de sus métricas). */
export interface VideoStat {
  publication: Publication;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  /** % medio visto; null si la red no lo da. */
  retentionPct: number | null;
  capturedOn: string;
  source: string;
}

/** Detalle de un vídeo publicado: guion, aprobación, evolución de vistas y coste de producción. */
export interface VideoDetail {
  content: ContentItem | null;
  approval: Approval | null;
  viewsHistory: { d: string; v: number }[];
  /** Coste de producción registrado (agentes, voz, vídeo); null si no hay registro. */
  costUsd: number | null;
}
