import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, SearchX, MessageSquare, BarChart3, Film, CalendarDays, Target, Wallet, Compass } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Segmented } from "../components/ui/Segmented";
import { EmptyState } from "../components/ui/EmptyState";
import { PlatformMark } from "../components/ui/PlatformMark";
import { getAccount } from "../lib/data";
import type { Account } from "../lib/types";

const TABS = [
  { value: "agent", label: "Agente", icon: MessageSquare, body: "Conversación con el agente de esta cuenta, con acceso a sus datos reales (Fase 4)." },
  { value: "stats", label: "Estadísticas", icon: BarChart3, body: "Seguidores, visualizaciones, retención e interacciones desde la API oficial (Fase 7)." },
  { value: "content", label: "Contenido", icon: Film, body: "Vídeos publicados y en producción de esta cuenta (Fase 5)." },
  { value: "calendar", label: "Calendario", icon: CalendarDays, body: "Publicaciones programadas de esta cuenta." },
  { value: "strategy", label: "Estrategia", icon: Compass, body: "Línea editorial, público y patrones aprendidos." },
  { value: "goals", label: "Objetivos", icon: Target, body: "Metas de crecimiento y monetización con su progreso." },
  { value: "money", label: "Ingresos y costes", icon: Wallet, body: "Ingresos, gasto por vídeo y rentabilidad de la cuenta (Fase 7)." },
] as const;

type Tab = (typeof TABS)[number]["value"];

export default function AccountDetail() {
  const { id = "" } = useParams();
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [tab, setTab] = useState<Tab>("agent");
  useEffect(() => { getAccount(id).then(setAccount); }, [id]);

  if (account === undefined) return null;
  if (account === null) {
    return (
      <Panel>
        <EmptyState icon={SearchX} title="Cuenta no encontrada" body="No existe ninguna cuenta con este identificador."
          action={<Link to="/accounts" className="text-sm text-gold hover:text-gold-2">Volver a My Accounts</Link>} />
      </Panel>
    );
  }

  const current = TABS.find((t) => t.value === tab)!;
  return (
    <>
      <Link to="/accounts" className="mb-4 inline-flex items-center gap-1.5 text-sm text-fog hover:text-paper"><ArrowLeft size={15} /> Cuentas</Link>
      <PageHeader n="02 · Cuenta" title={account.name} lead={`@${account.handle} · ${account.niche} · ${account.language}`} actions={<PlatformMark id={account.platform} withName />} />
      <div className="mb-5 overflow-x-auto"><Segmented label="Secciones de la cuenta" value={tab} onChange={setTab} options={TABS.map(({ value, label }) => ({ value, label }))} /></div>
      <Panel><EmptyState icon={current.icon} title={current.label} body={current.body} /></Panel>
    </>
  );
}
