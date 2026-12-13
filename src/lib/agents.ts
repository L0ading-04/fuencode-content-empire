// Roles de agente del sistema de contenido. Son DEFINICIONES (qué hace cada rol),
// no actividad: el estado real vendrá de la tabla agent_tasks (Fase 4).
export type AgentRole = "researcher" | "creative" | "producer" | "analyst";

export interface AgentRoleDef {
  id: AgentRole;
  name: string;
  mission: string;
  steps: number[]; // pasos del pipeline de contenido que cubre (1-12)
  defaultModel: string;
}

export const AGENT_ROLES: AgentRoleDef[] = [
  {
    id: "researcher",
    name: "Investigador",
    mission: "Investiga temas, detecta tendencias y analiza contenido de referencia.",
    steps: [1, 2, 3, 4],
    defaultModel: "claude-sonnet-5-5",
  },
  {
    id: "creative",
    name: "Creativo",
    mission: "Convierte patrones en ideas originales, guiones y prompts visuales.",
    steps: [5, 6, 7],
    defaultModel: "claude-opus-5-5",
  },
  {
    id: "producer",
    name: "Producción",
    mission: "Prepara voz en off, monta el vídeo, añade subtítulos y revisa calidad.",
    steps: [8, 9, 10, 11],
    defaultModel: "claude-haiku-5-5",
  },
  {
    id: "analyst",
    name: "Analista",
    mission: "Estudia resultados, aprende de lo publicado y prepara la publicación.",
    steps: [12],
    defaultModel: "claude-sonnet-5-5",
  },
];

export const PIPELINE_STEPS = [
  "Investigar temas",
  "Detectar tendencias",
  "Analizar referencias",
  "Extraer patrones",
  "Crear ideas originales",
  "Redactar guiones",
  "Generar prompts visuales",
  "Preparar voz en off",
  "Generar o montar vídeo",
  "Añadir subtítulos",
  "Revisar calidad",
  "Preparar publicación",
] as const;
