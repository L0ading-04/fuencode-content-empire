import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bot, SendHorizontal } from "lucide-react";
import { Button } from "./ui/Button";
import { Badge } from "./ui/Badge";
import { EmptyState } from "./ui/EmptyState";
import { getAgentSpend, getOrCreateAccountAgent, listAgentMessages, sendAgentMessage } from "../lib/data";
import { MODELS } from "../lib/models";
import { fmtUsd } from "../lib/format";
import type { Account, Agent, AgentMessage, AgentSpend } from "../lib/types";

const SUGGESTIONS = [
  "¿Cómo va esta cuenta?",
  "Busca nuevas ideas para esta temática.",
  "Escribe cinco guiones.",
  "¿Qué deberíamos cambiar esta semana?",
  "Prepara el contenido de mañana.",
];

const ACTION_LABEL: Record<string, string> = { save_ideas: "Ideas guardadas", save_script: "Guion guardado", remember: "Nota en memoria" };

export function AgentChat({ account }: { account: Account }) {
  const [agent, setAgent] = useState<Agent | null>(null);
  const [spend, setSpend] = useState<AgentSpend | null>(null);
  const [msgs, setMsgs] = useState<AgentMessage[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastActions, setLastActions] = useState<string[]>([]);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const a = await getOrCreateAccountAgent(account);
        const [m, s] = await Promise.all([listAgentMessages(account.id), getAgentSpend(a.id)]);
        if (live) { setAgent(a); setMsgs(m); setSpend(s); }
      } catch (e) { if (live) setError((e as Error).message); }
    })();
    return () => { live = false; };
  }, [account]);

  useEffect(() => { end.current?.scrollIntoView?.({ behavior: "smooth", block: "end" }); }, [msgs, busy]);

  async function send(message: string) {
    if (!agent || !message.trim() || busy) return;
    setBusy(true); setError(null); setLastActions([]);
    const optimistic: AgentMessage = { id: `tmp-${Date.now()}`, role: "user", content: message.trim(), costUsd: 0, createdAt: new Date().toISOString() };
    setMsgs((m) => [...m, optimistic]);
    setText("");
    try {
      const r = await sendAgentMessage(account.id, message.trim());
      setMsgs((m) => [...m, { id: `r-${Date.now()}`, role: "assistant", content: r.reply, costUsd: r.costUsd, createdAt: new Date().toISOString() }]);
      setLastActions(r.actions);
      setSpend(await getAgentSpend(agent.id));
    } catch (e) {
      setMsgs((m) => m.filter((x) => x.id !== optimistic.id));
      setText(message);
      setError((e as Error).message);
    } finally { setBusy(false); }
  }

  const submit = (e: FormEvent) => { e.preventDefault(); send(text); };
  const modelName = MODELS.find((m) => m.id === agent?.model)?.name ?? agent?.model;

  return (
    <div className="surface flex h-[640px] flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <div className="flex items-center gap-3">
          <div className={`grid size-9 place-items-center rounded-lg border ${busy ? "border-teal/60 text-teal" : "border-line text-gold-2"}`}><Bot size={17} /></div>
          <div>
            <p className="font-medium">{agent?.name ?? "Agente"}</p>
            <p className="text-xs text-fog">{modelName ?? "—"}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs text-fog">
          {busy ? <Badge tone="teal" dot>Trabajando</Badge> : agent && !agent.active ? <Badge tone="warn">Desactivado</Badge> : null}
          {agent && spend && (
            <span className="num" title="Gasto registrado / presupuesto">
              Hoy {fmtUsd(spend.todayUsd)} / {fmtUsd(agent.budgetDailyUsd)} · Mes {fmtUsd(spend.monthUsd)} / {fmtUsd(agent.budgetMonthlyUsd)}
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5" aria-live="polite">
        {msgs.length === 0 && !busy && (
          <EmptyState compact icon={Bot} title="Habla con el agente de esta cuenta" body="Consulta los datos reales de la cuenta, propone ideas y guiones y los guarda como borradores. Nunca publica sin tu aprobación." />
        )}
        {msgs.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-xl px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap ${m.role === "user" ? "bg-graphite-3 text-paper" : "border border-line bg-coal-2 text-fog-2"}`}>
              {m.content}
              {m.role === "assistant" && m.costUsd > 0 && <p className="num mt-2 text-xs text-fog">{fmtUsd(m.costUsd)}</p>}
            </div>
          </div>
        ))}
        {busy && <p className="animate-pulse-soft text-sm text-teal">El agente está consultando los datos de la cuenta…</p>}
        {lastActions.length > 0 && (
          <div className="flex flex-wrap gap-2">{[...new Set(lastActions)].map((a) => <Badge key={a} tone="gold">{ACTION_LABEL[a] ?? a}</Badge>)}</div>
        )}
        <div ref={end} />
      </div>

      {error && <p role="alert" className="border-t border-line px-5 py-2 text-sm text-bad">{error}</p>}

      <div className="border-t border-line px-5 py-3">
        {msgs.length === 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" disabled={!agent || busy} onClick={() => send(s)} className="rounded-full border border-line px-3 py-1 text-sm text-fog-2 hover:border-gold/50 hover:text-paper disabled:opacity-40">{s}</button>
            ))}
          </div>
        )}
        <form onSubmit={submit} className="flex items-end gap-2">
          <label className="sr-only" htmlFor="agent-input">Mensaje para el agente</label>
          <textarea id="agent-input" rows={2} value={text} maxLength={4000} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }}
            placeholder="Escribe una instrucción… (Enter para enviar)" className="flex-1 resize-none rounded-lg border border-line bg-coal-2 px-3 py-2 text-paper placeholder:text-fog/60 focus:border-gold/60 focus:outline-none" />
          <Button type="submit" variant="gold" disabled={!agent || busy || !text.trim()} aria-label="Enviar"><SendHorizontal size={16} /></Button>
        </form>
      </div>
    </div>
  );
}
