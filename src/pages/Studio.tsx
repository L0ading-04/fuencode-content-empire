import { useState } from "react";
import { Lightbulb, TrendingUp, FileText, Wand2, Clapperboard, Library, ShieldCheck } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Segmented } from "../components/ui/Segmented";
import { EmptyState } from "../components/ui/EmptyState";
import { AGENT_ROLES, PIPELINE_STEPS } from "../lib/agents";

const TABS = [
  { value: "ideas", label: "Ideas", icon: Lightbulb, body: "Ideas originales generadas a partir de patrones de éxito, nunca copias de vídeos ajenos." },
  { value: "trends", label: "Tendencias", icon: TrendingUp, body: "Temas en auge por nicho e idioma, con sus fuentes." },
  { value: "scripts", label: "Guiones", icon: FileText, body: "Guiones por cuenta con gancho, desarrollo y llamada a la acción." },
  { value: "prompts", label: "Prompts", icon: Wand2, body: "Prompts visuales para imágenes y escenas de cada guion." },
  { value: "production", label: "Producción", icon: Clapperboard, body: "Voz en off, montaje con FFmpeg y subtítulos, con su estado." },
  { value: "library", label: "Biblioteca", icon: Library, body: "Todo el contenido producido, buscable por cuenta y plataforma." },
  { value: "review", label: "Revisión", icon: ShieldCheck, body: "Cola de aprobación. Nada se publica sin tu visto bueno." },
] as const;

type Tab = (typeof TABS)[number]["value"];

export default function Studio() {
  const [tab, setTab] = useState<Tab>("ideas");
  const current = TABS.find((t) => t.value === tab)!;
  const roleOf = (step: number) => AGENT_ROLES.find((r) => r.steps.includes(step))!;

  return (
    <>
      <PageHeader n="04 · Content Studio" title="Estudio de contenido" lead="De la investigación a la publicación en 12 pasos, cada uno asignado a un agente y con revisión humana al final." />

      <Panel title="Pipeline de producción" meta="0 piezas en curso" className="mb-6">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {PIPELINE_STEPS.map((s, i) => (
            <li key={s} className="rounded-lg border border-line bg-coal-2 p-3">
              <p className="font-mono text-[10px] text-gold">{String(i + 1).padStart(2, "0")}</p>
              <p className="mt-1 text-sm leading-snug text-paper">{s}</p>
              <p className="mt-2 text-[11px] text-fog">{roleOf(i + 1).name} · <span className="num">0</span></p>
            </li>
          ))}
        </ol>
      </Panel>

      <div className="mb-5 overflow-x-auto"><Segmented label="Secciones del estudio" value={tab} onChange={setTab} options={TABS.map(({ value, label }) => ({ value, label }))} /></div>
      <Panel><EmptyState icon={current.icon} title={`${current.label}: vacío`} body={current.body} /></Panel>
    </>
  );
}
