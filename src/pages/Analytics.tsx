import { useState } from "react";
import { TrendingUp, Eye, Timer, Heart, GitCompare, Trophy } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Segmented } from "../components/ui/Segmented";
import { EmptyState } from "../components/ui/EmptyState";

const PANELS = [
  { title: "Evolución de seguidores", icon: TrendingUp, body: "Serie diaria por cuenta desde Instagram Insights, TikTok Display API y YouTube Analytics." },
  { title: "Visualizaciones", icon: Eye, body: "Vistas por vídeo y por día." },
  { title: "Retención", icon: Timer, body: "Curva de audiencia (disponible en YouTube Analytics; parcial en otras plataformas)." },
  { title: "Interacciones", icon: Heart, body: "Me gusta, comentarios, compartidos y guardados." },
  { title: "Comparativas", icon: GitCompare, body: "Cuentas y plataformas lado a lado." },
  { title: "Vídeos más exitosos", icon: Trophy, body: "Ranking con los patrones que el sistema aprende de ellos." },
];

export default function Analytics() {
  const [scope, setScope] = useState<"all" | "single">("all");
  return (
    <>
      <PageHeader n="06 · Analytics" title="Rendimiento" lead="Métricas reales importadas de las APIs oficiales. Sin datos de muestra." actions={
        <Segmented label="Alcance" value={scope} onChange={setScope} options={[{ value: "all", label: "General" }, { value: "single", label: "Por cuenta" }]} />
      } />
      <div className="grid gap-6 md:grid-cols-2">
        {PANELS.map((p) => (
          <Panel key={p.title} title={p.title}><EmptyState compact icon={p.icon} title="Sin datos" body={p.body} /></Panel>
        ))}
      </div>
    </>
  );
}
