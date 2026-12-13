// Precios por millón de tokens (copia de agent-chat/prices.ts y src/lib/models.ts; mantener sincronizado).
export const PRICES: Record<string, { input: number; output: number; cacheRead: number }> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01 },
  // Posibles modelos de respaldo si el principal rechaza una petición.
  "claude-opus-5": { input: 5, output: 25, cacheRead: 0.5 },
  "claude-opus-4-8": { input: 5, output: 25, cacheRead: 0.5 },
  "claude-sonnet-5": { input: 2, output: 10, cacheRead: 0.2 },
};

export interface Usage {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
}

/** Coste en USD de una respuesta. Modelo desconocido => precio más alto conocido (nunca infravalorar). */
export function costOf(model: string, u: Usage): number {
  const p = PRICES[model] ?? { input: 5, output: 25, cacheRead: 0.5 };
  const cacheWrite = (u.cache_creation_input_tokens ?? 0) * p.input * 1.25;
  return (u.input_tokens * p.input + u.output_tokens * p.output + (u.cache_read_input_tokens ?? 0) * p.cacheRead + cacheWrite) / 1e6;
}
