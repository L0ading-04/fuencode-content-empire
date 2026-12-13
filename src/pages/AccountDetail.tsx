import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, SearchX, BarChart3, Film, CalendarDays, Target, Wallet, Trash2 } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Segmented } from "../components/ui/Segmented";
import { EmptyState } from "../components/ui/EmptyState";
import { PlatformMark } from "../components/ui/PlatformMark";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { AccountForm, STATUS_LABEL } from "../components/AccountForm";
import { AgentChat } from "../components/AgentChat";
import { deleteAccount, getAccount, updateAccount } from "../lib/data";
import { LANGUAGES } from "../lib/niches";
import type { Account } from "../lib/types";

const PENDING = {
  stats: { icon: BarChart3, body: "Seguidores, visualizaciones, retención e interacciones desde la API oficial (Fase 7)." },
  content: { icon: Film, body: "Las ideas, guiones y piezas de esta cuenta se gestionan en Content Studio (filtra por la cuenta)." },
  calendar: { icon: CalendarDays, body: "Publicaciones programadas de esta cuenta." },
  goals: { icon: Target, body: "Metas de crecimiento y monetización con su progreso." },
  money: { icon: Wallet, body: "Ingresos, gasto por vídeo y rentabilidad de la cuenta (Fase 7)." },
} as const;

const TABS = [
  { value: "general", label: "General" },
  { value: "agent", label: "Agente" },
  { value: "stats", label: "Estadísticas" },
  { value: "content", label: "Contenido" },
  { value: "calendar", label: "Calendario" },
  { value: "goals", label: "Objetivos" },
  { value: "money", label: "Ingresos y costes" },
  { value: "settings", label: "Configurar" },
] as const;

type Tab = (typeof TABS)[number]["value"];

const langName = (c: string) => LANGUAGES.find((l) => l.code === c)?.name ?? c;

export default function AccountDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [tab, setTab] = useState<Tab>("general");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saved, setSaved] = useState(false);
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

  return (
    <>
      <Link to="/accounts" className="mb-4 inline-flex items-center gap-1.5 text-sm text-fog hover:text-paper"><ArrowLeft size={15} /> Cuentas</Link>
      <PageHeader n="02 · Cuenta" title={account.name}
        lead={[account.handle && `@${account.handle}`, account.niche || "Sin nicho", langName(account.language)].filter(Boolean).join(" · ")}
        actions={<><Badge tone={account.status === "active" ? "teal" : "neutral"} dot={account.status === "active"}>{STATUS_LABEL[account.status]}</Badge><PlatformMark id={account.platform} withName /></>} />
      <div className="mb-5 overflow-x-auto"><Segmented label="Secciones de la cuenta" value={tab} onChange={(t) => { setTab(t); setSaved(false); }} options={[...TABS]} /></div>

      {tab === "general" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Estrategia"><p className="whitespace-pre-wrap text-fog-2">{account.strategy || "Sin estrategia definida. Añádela en Configurar."}</p></Panel>
          <Panel title="Público objetivo"><p className="text-fog-2">{account.audience || "Sin definir."}</p>
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
              <dt className="text-fog">Conexión con {account.platform === "youtube" ? "YouTube" : account.platform === "tiktok" ? "TikTok" : "Instagram"}</dt>
              <dd>{account.connected ? <Badge tone="teal" dot>Conectada</Badge> : <Badge>No conectada · Fase 6</Badge>}</dd>
              <dt className="text-fog">Creada</dt><dd className="num">{new Date(account.createdAt).toLocaleDateString("es-ES")}</dd>
            </dl>
          </Panel>
        </div>
      )}

      {tab === "agent" && <AgentChat account={account} />}

      {tab in PENDING && (() => { const p = PENDING[tab as keyof typeof PENDING]; const label = TABS.find((t) => t.value === tab)!.label; return <Panel><EmptyState icon={p.icon} title={label} body={p.body} /></Panel>; })()}

      {tab === "settings" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Panel title="Configuración" className="lg:col-span-2">
            {saved && <p role="status" className="mb-4 text-sm text-teal">Cambios guardados.</p>}
            <AccountForm lockPlatform submitLabel="Guardar cambios"
              initial={{ name: account.name, handle: account.handle, platform: account.platform, niche: account.niche, language: account.language, audience: account.audience, strategy: account.strategy, status: account.status }}
              onSubmit={async (v) => { setAccount(await updateAccount(account.id, v)); setSaved(true); }} />
          </Panel>
          <Panel title="Zona de peligro">
            <p className="text-sm text-fog-2">Eliminar la cuenta borra también su contenido, tareas, métricas e ingresos en esta app. No afecta a la cuenta real en la plataforma.</p>
            {!confirmDelete
              ? <Button className="mt-4" variant="outline" onClick={() => setConfirmDelete(true)}><Trash2 size={15} /> Eliminar cuenta</Button>
              : <div className="mt-4 flex gap-2">
                  <Button variant="ghost" onClick={() => setConfirmDelete(false)}>Cancelar</Button>
                  <Button className="!bg-bad !text-coal font-semibold" onClick={async () => { await deleteAccount(account.id, account.name); navigate("/accounts"); }}>Sí, eliminar</Button>
                </div>}
          </Panel>
        </div>
      )}
    </>
  );
}
