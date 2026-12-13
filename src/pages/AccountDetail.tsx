import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, SearchX, Film, Trash2, Eye, Flame, MessageSquare, Pencil, TrendingUp, Wallet, Target, Users } from "lucide-react";
import { Panel } from "../components/ui/Panel";
import { Segmented } from "../components/ui/Segmented";
import { EmptyState } from "../components/ui/EmptyState";
import { PlatformMark } from "../components/ui/PlatformMark";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Stat } from "../components/ui/Stat";
import { Avatar } from "../components/ui/Avatar";
import { VideoThumb } from "../components/VideoThumb";
import { TopVideos, fmtCompact } from "../components/VideoBoard";
import { AccountForm, STATUS_LABEL } from "../components/AccountForm";
import { AgentChat } from "../components/AgentChat";
import { deleteAccount, getAccount, listCosts, listMetrics, listPublications, listRevenues, listVideoStats, updateAccount } from "../lib/data";
import { currentMonth, latestMetrics, monthOf, rankVideos, summarize, type RankedVideo } from "../lib/money";
import { fmtUsd } from "../lib/format";
import { LANGUAGES } from "../lib/niches";
import { PLATFORMS } from "../lib/platforms";
import { paletteFor } from "../lib/visual";
import type { Account, Cost, MetricSnapshot, Publication, Revenue } from "../lib/types";

const TABS = [
  { value: "videos", label: "Vídeos" },
  { value: "stats", label: "Rendimiento" },
  { value: "agent", label: "Agente" },
  { value: "about", label: "Estrategia" },
  { value: "settings", label: "Configurar" },
] as const;
type Tab = (typeof TABS)[number]["value"];

const langName = (c: string) => LANGUAGES.find((l) => l.code === c)?.name ?? c;
const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "2-digit" }) : "—");

export default function AccountDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [tab, setTab] = useState<Tab>("videos");
  const [videos, setVideos] = useState<RankedVideo[]>([]);
  const [metrics, setMetrics] = useState<MetricSnapshot[]>([]);
  const [revenues, setRevenues] = useState<Revenue[]>([]);
  const [costs, setCosts] = useState<Cost[]>([]);
  const [pubs, setPubs] = useState<Publication[]>([]);
  useEffect(() => {
    getAccount(id).then(setAccount).catch(() => setAccount(null));
    // Cada bloque falla por separado; los datos son de esta cuenta y salen de la capa de datos.
    listVideoStats().then((v) => setVideos(rankVideos(v).filter((x) => x.publication.accountId === id))).catch(() => undefined);
    listMetrics().then((m) => setMetrics(m.filter((x) => x.accountId === id))).catch(() => undefined);
    listRevenues().then((r) => setRevenues(r.filter((x) => x.accountId === id))).catch(() => undefined);
    listCosts().then((c) => setCosts(c.filter((x) => x.accountId === id))).catch(() => undefined);
    listPublications().then((p) => setPubs(p.filter((x) => x.accountId === id))).catch(() => undefined);
  }, [id]);

  if (account === undefined) return null;
  if (account === null) {
    return (
      <Panel>
        <EmptyState icon={SearchX} title="Cuenta no encontrada" body="No existe ninguna cuenta con este identificador."
          action={<Link to="/accounts" className="text-sm text-gold hover:text-gold-2">Volver a My Accounts</Link>} />
      </Panel>
    );
  }

  const latest = latestMetrics(metrics).get(account.id);
  const money = summarize(currentMonth(), revenues, costs, pubs);
  const hasMoney = money.revenue > 0 || money.cost > 0;
  const published = pubs.filter((p) => p.status === "published").length;
  const engagement = videos.length ? Math.round((videos.reduce((s, v) => s + v.engagement, 0) / videos.length) * 10) / 10 : null;

  return (
    <>
      <Link to="/accounts" className="mb-4 inline-flex items-center gap-1.5 text-sm text-fog hover:text-paper"><ArrowLeft size={15} /> Cuentas</Link>
      <ProfileHero account={account} onTab={setTab} />

      <section aria-label="Cifras de la cuenta" className="surface mb-6 grid grid-cols-2 gap-x-6 gap-y-6 p-5 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Seguidores" value={latest?.followers != null ? fmtCompact(latest.followers) : null} accent="teal" />
        <Stat label="Visualizaciones" value={latest?.views != null ? fmtCompact(latest.views) : null} />
        <Stat label="Vídeos publicados" value={pubs.length ? String(published) : null} hint="Confirmados por API" />
        <Stat label="Interacción media" value={engagement !== null ? `${engagement}%` : null} />
        <Stat label="Ingresos (mes)" value={hasMoney ? fmtUsd(money.revenue) : null} accent="gold" />
        <Stat label="Beneficio (mes)" value={hasMoney ? fmtUsd(money.net) : null} accent="gold" />
      </section>

      <div className="mb-5 overflow-x-auto"><Segmented label="Secciones de la cuenta" value={tab} onChange={setTab} options={[...TABS]} /></div>

      {tab === "videos" && <VideoGrid videos={videos} account={account} />}
      {tab === "stats" && <Performance account={account} videos={videos} metrics={metrics} revenues={revenues} costs={costs} />}
      {tab === "agent" && <AgentChat account={account} />}
      {tab === "about" && <About account={account} />}
      {tab === "settings" && <SettingsTab account={account} onSaved={setAccount} onDeleted={() => navigate("/accounts")} />}
    </>
  );
}

/** Cabecera tipo perfil de red social: portada, foto, nombre y acciones. */
function ProfileHero({ account, onTab }: { account: Account; onTab: (t: Tab) => void }) {
  const [a, b] = paletteFor(account.name);
  const platform = PLATFORMS.find((p) => p.id === account.platform);
  return (
    <section className="surface mb-4 overflow-hidden !p-0">
      <div className="relative h-28 sm:h-40" style={{ background: `radial-gradient(70% 140% at 85% 0%, ${a}cc, transparent 60%), radial-gradient(60% 120% at 10% 100%, ${b}, transparent 70%), linear-gradient(120deg, ${b}, #0f1114)` }} aria-hidden>
        <div className="absolute inset-0 opacity-40" style={{ backgroundImage: "linear-gradient(rgb(255 255 255 / 0.06) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.06) 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 to-transparent" />
      </div>
      <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:gap-6">
        <div className="-mt-12 sm:-mt-16"><Avatar size="xl" name={account.name} niche={account.niche} platform={account.platform} /></div>
        <div className="min-w-0 flex-1 sm:pb-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl leading-tight sm:text-4xl">{account.name}</h1>
            <Badge tone={account.status === "active" ? "teal" : "neutral"} dot={account.status === "active"}>{STATUS_LABEL[account.status]}</Badge>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fog-2">
            <span className="inline-flex items-center gap-1.5"><PlatformMark id={account.platform} />{account.handle ? `@${account.handle}` : platform?.name}</span>
            <span>{account.niche || "Sin nicho"}</span>
            <span>{langName(account.language)}</span>
            <span>{account.connected ? "Conectada" : "Sin conectar"}</span>
          </p>
        </div>
        <div className="flex gap-2 sm:pb-1">
          <Button onClick={() => onTab("agent")}><MessageSquare size={15} /> Hablar con su agente</Button>
          <Button variant="outline" aria-label="Editar cuenta" onClick={() => onTab("settings")}><Pencil size={15} /><span className="hidden sm:inline">Editar</span></Button>
        </div>
      </div>
    </section>
  );
}

/** Cuadrícula de vídeos tipo feed, de 2 columnas en móvil a 5 en pantallas grandes. */
function VideoGrid({ videos, account }: { videos: RankedVideo[]; account: Account }) {
  const [order, setOrder] = useState<"recent" | "top">("recent");
  const [limit, setLimit] = useState(15);
  const sorted = useMemo(() => order === "top" ? [...videos].sort((a, b) => b.views - a.views)
    : [...videos].sort((a, b) => (b.publication.publishedAt ?? "").localeCompare(a.publication.publishedAt ?? "")), [videos, order]);
  if (!videos.length) {
    return <Panel><EmptyState icon={Film} title="Todavía no hay vídeos publicados" body="Cuando conectes esta cuenta (Fase 6) aquí verás cada vídeo con sus vistas. Para ver un ejemplo, activa el modo demo en el menú." /></Panel>;
  }
  return (
    <Panel title={`${videos.length} vídeos`} meta={<Segmented label="Orden" value={order} onChange={(o) => { setOrder(o); setLimit(15); }} options={[{ value: "recent", label: "Recientes" }, { value: "top", label: "Más vistos" }]} />}>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {sorted.slice(0, limit).map((v) => {
          const hit = v.vsAccount >= 2;
          return (
            <li key={v.publication.id} className="group">
              <div className="relative transition-transform duration-200 group-hover:-translate-y-0.5">
                <VideoThumb size="fill" title={v.publication.title} niche={account.niche} platform={account.platform} />
                <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-xs font-medium text-white backdrop-blur"><Eye size={12} aria-hidden />{fmtCompact(v.views)}</span>
                {hit && <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md bg-gold px-1.5 py-0.5 text-xs font-semibold text-coal"><Flame size={12} aria-hidden />×{v.vsAccount}</span>}
              </div>
              <p className="mt-2 line-clamp-2 text-sm leading-snug text-paper">{v.publication.title}</p>
              <p className="mt-0.5 text-xs text-fog">{fmtDate(v.publication.publishedAt)} · {v.engagement}% interacción</p>
            </li>
          );
        })}
      </ul>
      {limit < sorted.length && <div className="mt-5 text-center"><Button variant="outline" onClick={() => setLimit((l) => l + 15)}>Ver más vídeos</Button></div>}
    </Panel>
  );
}

/** Rendimiento: evolución de seguidores, mejores vídeos y dinero de los últimos meses. */
function Performance({ account, videos, metrics, revenues, costs }: { account: Account; videos: RankedVideo[]; metrics: MetricSnapshot[]; revenues: Revenue[]; costs: Cost[] }) {
  const series = [...metrics].filter((m) => m.followers !== null).sort((a, b) => a.capturedOn.localeCompare(b.capturedOn)).map((m) => ({ d: m.capturedOn, v: m.followers as number }));
  const months = [...new Set([...revenues.map((r) => monthOf(r.occurredOn)), ...costs.map((c) => monthOf(c.occurredOn))])].sort().slice(-6);
  const rows = months.map((m) => {
    const rev = revenues.filter((r) => monthOf(r.occurredOn) === m).reduce((s, r) => s + r.amountUsd, 0);
    const cost = costs.filter((c) => monthOf(c.occurredOn) === m).reduce((s, c) => s + c.amountUsd, 0);
    return { m, rev, cost };
  });
  const maxRev = Math.max(1, ...rows.map((r) => r.rev));
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Seguidores" meta={series.length ? `${series.length} mediciones` : undefined}>
        {series.length < 2 ? <EmptyState compact icon={Users} title="Aún no hay evolución" body="Hacen falta al menos dos mediciones (Rendimiento > apuntar cifras, o la API en la Fase 6)." /> : <Sparkline points={series} />}
      </Panel>
      <Panel title="Dinero por mes">
        {!rows.length ? <EmptyState compact icon={Wallet} title="Sin ingresos ni gastos" body="Apúntalos en Revenue & Costs y aparecerán aquí." /> : (
          <ul className="space-y-3">
            {rows.map((r) => (
              <li key={r.m} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3 text-sm">
                <span className="text-fog">{new Date(`${r.m}-01T12:00:00`).toLocaleDateString("es-ES", { month: "short", year: "2-digit" })}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-white/[0.06]"><span className="block h-full rounded-full bg-gold" style={{ width: `${(r.rev / maxRev) * 100}%` }} /></span>
                <span className="num text-right"><span className="text-paper">{fmtUsd(r.rev)}</span> <span className="text-fog">· neto {fmtUsd(r.rev - r.cost)}</span></span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <div className="lg:col-span-2"><TopVideos videos={videos} accounts={[account]} title="Sus vídeos que han triunfado" /></div>
    </div>
  );
}

function Sparkline({ points }: { points: { d: string; v: number }[] }) {
  const W = 600, H = 160, P = 8;
  const min = Math.min(...points.map((p) => p.v)), max = Math.max(...points.map((p) => p.v));
  const x = (i: number) => P + (i / (points.length - 1)) * (W - 2 * P);
  const y = (v: number) => H - P - ((v - min) / Math.max(1, max - min)) * (H - 2 * P);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const first = points[0], last = points[points.length - 1];
  const growth = last.v - first.v;
  return (
    <div>
      <p className="mb-3 flex items-baseline gap-3"><span className="num font-display text-3xl text-paper">{fmtCompact(last.v)}</span>
        <span className={`inline-flex items-center gap-1 text-sm ${growth >= 0 ? "text-teal" : "text-bad"}`}><TrendingUp size={14} aria-hidden />{growth >= 0 ? "+" : ""}{fmtCompact(growth)} desde {fmtDate(first.d)}</span></p>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-40 w-full" role="img" aria-label={`Seguidores de ${fmtCompact(first.v)} a ${fmtCompact(last.v)}`} preserveAspectRatio="none">
        <defs><linearGradient id="spark" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--color-teal)" stopOpacity="0.35" /><stop offset="1" stopColor="var(--color-teal)" stopOpacity="0" /></linearGradient></defs>
        <path d={`${line} L${x(points.length - 1)},${H} L${x(0)},${H} Z`} fill="url(#spark)" />
        <path d={line} fill="none" stroke="var(--color-teal)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function About({ account }: { account: Account }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Estrategia"><p className="whitespace-pre-wrap text-fog-2">{account.strategy || "Sin estrategia definida. Añádela en Configurar."}</p></Panel>
      <Panel title="Público objetivo"><p className="text-fog-2">{account.audience || "Sin definir."}</p>
        <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
          <dt className="text-fog">Conexión con {PLATFORMS.find((p) => p.id === account.platform)?.name}</dt>
          <dd>{account.connected ? <Badge tone="teal" dot>Conectada</Badge> : <Badge>No conectada · Fase 6</Badge>}</dd>
          <dt className="text-fog">Creada</dt><dd className="num">{new Date(account.createdAt).toLocaleDateString("es-ES")}</dd>
        </dl>
      </Panel>
      <Panel title="Objetivos" className="lg:col-span-2"><EmptyState compact icon={Target} title="Sin objetivos todavía" body="Metas de crecimiento y monetización con su progreso (próximamente)." /></Panel>
    </div>
  );
}

function SettingsTab({ account, onSaved, onDeleted }: { account: Account; onSaved: (a: Account) => void; onDeleted: () => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Panel title="Configuración" className="lg:col-span-2">
        {saved && <p role="status" className="mb-4 text-sm text-teal">Cambios guardados.</p>}
        <AccountForm lockPlatform submitLabel="Guardar cambios"
          initial={{ name: account.name, handle: account.handle, platform: account.platform, niche: account.niche, language: account.language, audience: account.audience, strategy: account.strategy, status: account.status }}
          onSubmit={async (v) => { onSaved(await updateAccount(account.id, v)); setSaved(true); }} />
      </Panel>
      <Panel title="Zona de peligro">
        <p className="text-sm text-fog-2">Eliminar la cuenta borra también su contenido, tareas, métricas e ingresos en esta app. No afecta a la cuenta real en la plataforma.</p>
        {!confirmDelete
          ? <Button className="mt-4" variant="outline" onClick={() => setConfirmDelete(true)}><Trash2 size={15} /> Eliminar cuenta</Button>
          : <div className="mt-4 flex gap-2">
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>Cancelar</Button>
              <Button className="!bg-bad !text-coal font-semibold" onClick={async () => { await deleteAccount(account.id, account.name); onDeleted(); }}>Sí, eliminar</Button>
            </div>}
      </Panel>
    </div>
  );
}

