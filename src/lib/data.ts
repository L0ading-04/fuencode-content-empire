import { supabaseConfigured } from "./supabase";
import type { Account, AgentTask, Publication } from "./types";

// Capa de datos única. Hasta la Fase 3 no hay base de datos: devuelve listas
// vacías y la interfaz muestra estados vacíos. NUNCA devolver datos inventados.
export const dataSource = supabaseConfigured ? "supabase" : "none";

export async function listAccounts(): Promise<Account[]> {
  return [];
}

export async function getAccount(_id: string): Promise<Account | null> {
  return null;
}

export async function listAgentTasks(): Promise<AgentTask[]> {
  return [];
}

export async function listPublications(): Promise<Publication[]> {
  return [];
}
