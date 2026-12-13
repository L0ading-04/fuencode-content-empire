import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** true solo cuando hay proyecto Supabase configurado (Fase 3). */
export const supabaseConfigured = Boolean(url && key);

// Solo claves públicas en el navegador. La seguridad la aplican RLS y las Edge Functions.
export const supabase: SupabaseClient | null = supabaseConfigured ? createClient(url!, key!) : null;
