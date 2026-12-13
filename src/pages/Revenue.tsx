import { Receipt, Coins } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Stat } from "../components/ui/Stat";
import { EmptyState } from "../components/ui/EmptyState";

export default function Revenue() {
  return (
    <>
      <PageHeader n="07 · Revenue & Costs" title="Ingresos y costes" lead="Rentabilidad real por cuenta: lo que entra, lo que cuesta cada vídeo y lo que queda." />
      <Panel className="mb-6">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 xl:grid-cols-6">
          <Stat label="Ingresos (mes)" value={null} accent="gold" />
          <Stat label="Gastos (mes)" value={null} />
          <Stat label="Beneficio neto" value={null} accent="gold" />
          <Stat label="Coste por vídeo" value={null} />
          <Stat label="Coste por cuenta" value={null} />
          <Stat label="Rentabilidad" value={null} accent="teal" />
        </div>
      </Panel>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Ingresos por cuenta"><EmptyState compact icon={Coins} title="Sin ingresos registrados" body="Monetización de cada plataforma (programas de creadores, patrocinios, afiliación) registrada por cuenta." /></Panel>
        <Panel title="Gastos de herramientas"><EmptyState compact icon={Receipt} title="Sin gastos registrados" body="Claude, Supabase, n8n, voz y vídeo IA. El coste de IA se registra automáticamente por tarea." /></Panel>
      </div>
    </>
  );
}
