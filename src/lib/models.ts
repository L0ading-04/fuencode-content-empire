// Precios oficiales por millón de tokens (tabla de modelos de Anthropic, nov-2026).
// Se usan para estimar y registrar el coste de cada tarea.
export interface ModelPrice {
  id: string;
  name: string;
  inputPerM: number;
  outputPerM: number;
  use: string;
}

export const MODELS: ModelPrice[] = [
  { id: "claude-opus-5-5", name: "Claude Opus 5.5", inputPerM: 4, outputPerM: 20, use: "Estrategia, guiones de alto valor, análisis profundo" },
  { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5", inputPerM: 2, outputPerM: 10, use: "Investigación, chat de cuenta, tareas diarias" },
  { id: "claude-haiku-5-5", name: "Claude Haiku 5.5", inputPerM: 0.1, outputPerM: 0.5, use: "Clasificación, subtítulos, tareas masivas" },
];

/** Modelo por defecto de los agentes de cuenta (configurable por agente en Settings). */
export const AGENT_DEFAULT_MODEL = "claude-opus-5-5";

export function estimateCost(modelId: string, inputTokens: number, outputTokens: number): number {
  const m = MODELS.find((x) => x.id === modelId);
  if (!m) throw new Error(`Modelo desconocido: ${modelId}`);
  return (inputTokens / 1e6) * m.inputPerM + (outputTokens / 1e6) * m.outputPerM;
}
