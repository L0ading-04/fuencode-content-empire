import { NavLink } from "react-router-dom";
import { FlaskConical, FolderClosed, LogOut, Sparkles } from "lucide-react";
import { LIBRARY_NAV, TOOLS_NAV } from "../../lib/nav";
import { setDemo, useDemo } from "../../lib/demo";
import { supabase, supabaseConfigured } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { folderColor, inFolder, sortFolders } from "../../lib/library";
import { useLibrary } from "../../lib/useLibrary";
import { isEmbedded } from "../../lib/motion";

const row = "flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-[14px] transition-colors";
const link = ({ isActive }: { isActive: boolean }) => `${row} ${isActive ? "bg-white/[0.14] font-medium text-paper" : "text-fog-2 hover:bg-white/[0.06] hover:text-paper"}`;

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="mb-5"><p className="mb-1 px-2.5 text-xs font-semibold text-fog">{title}</p><ul className="space-y-0.5">{children}</ul></div>;
}
const Count = ({ n, alert }: { n: number; alert?: boolean }) => (n ? <span className={`num ml-auto shrink-0 text-xs ${alert ? "grid h-5 min-w-5 place-items-center rounded-full bg-[#ff3b30] px-1.5 font-semibold text-white" : "text-fog"}`}>{n}</span> : null);

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { session } = useAuth();
  const demo = useDemo();
  const { accounts, entries } = useLibrary();
  return (
    <nav aria-label="Principal" className="flex h-full flex-col overflow-y-auto px-3 pt-5">
      <Group title="Biblioteca">
        {LIBRARY_NAV.map(({ to, label, icon: Icon, count }) => (
          <li key={to}><NavLink to={to} end onClick={onNavigate} className={link}><Icon size={18} strokeWidth={1.8} className="shrink-0 text-gold" aria-hidden /><span>{label}</span>{count && <Count n={inFolder(entries, count).length} alert={count === "review"} />}</NavLink></li>
        ))}
      </Group>
      {accounts.length > 0 && (
        <Group title="Cuentas">
          {sortFolders(accounts, entries).map((a) => (
            <li key={a.id}><NavLink to={`/carpeta/${a.id}`} onClick={onNavigate} className={link}><FolderClosed size={18} className="shrink-0" style={{ color: folderColor(accounts, a.id), fill: "currentColor" }} aria-hidden /><span className="truncate">{a.name}</span><Count n={inFolder(entries, "review", a.id).length} alert /></NavLink></li>
          ))}
        </Group>
      )}
      <Group title="Herramientas">
        {TOOLS_NAV.map(({ to, label, icon: Icon }) => (
          <li key={to}><NavLink to={to} onClick={onNavigate} className={link}><Icon size={18} strokeWidth={1.7} className="shrink-0" aria-hidden /><span>{label}</span></NavLink></li>
        ))}
        {/* El estudio de JARVIS es del panel, no de esta app: se lo pedimos a la ventana que nos contiene. */}
        {isEmbedded() && <li><button type="button" className={`${row} text-fog-2 hover:bg-white/[0.06] hover:text-paper`} onClick={() => { window.parent.postMessage({ type: "fce-jarvis" }, window.location.origin); onNavigate?.(); }}><Sparkles size={18} strokeWidth={1.7} aria-hidden /><span>Estudio JARVIS</span></button></li>}
      </Group>
      <div className="mt-auto border-t border-white/10 px-2.5 py-4 text-xs">
        {!supabaseConfigured && <p className="mb-2 text-fog">Sin base de datos</p>}
        <button onClick={() => { setDemo(!demo); onNavigate?.(); }} aria-pressed={demo} className={`flex items-center gap-2 ${demo ? "text-gold-2" : "text-fog-2 hover:text-paper"}`}>
          <FlaskConical size={14} aria-hidden />{demo ? "Salir del modo demo" : "Modo demo"}
        </button>
        {session && (
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="truncate text-fog" title={session.user.email}>{session.user.email}</span>
            <button aria-label="Cerrar sesión" title="Cerrar sesión" onClick={() => supabase?.auth.signOut()} className="rounded p-1 text-fog hover:text-paper"><LogOut size={14} /></button>
          </div>
        )}
      </div>
    </nav>
  );
}
