import { NavLink } from "react-router-dom";
import { NAV } from "../../lib/nav";
import { LogOut, FlaskConical } from "lucide-react";
import { setDemo, useDemo } from "../../lib/demo";
import { supabase, supabaseConfigured } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { session } = useAuth();
  const demo = useDemo();
  return (
    <nav aria-label="Principal" className="flex h-full flex-col">
      <div className="px-5 pt-6 pb-8">
        <p className="font-display text-xl leading-none text-paper">
          Fuencode<span className="text-gold">.</span>
        </p>
        <p className="mt-1 font-mono text-[10px] tracking-[0.28em] text-fog uppercase">Content Empire</p>
      </div>
      <ul className="flex-1 space-y-0.5 px-3">
        {NAV.map(({ n, to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === "/"}
              onClick={onNavigate}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-colors ${
                  isActive ? "bg-white/[0.08] text-paper shadow-[0_1px_0_rgb(255_255_255/0.06)_inset]" : "text-fog hover:bg-white/[0.04] hover:text-paper"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-teal" aria-hidden />}
                  <span className={`font-mono text-[10px] ${isActive ? "text-gold" : "text-fog/60"}`}>{n}</span>
                  <Icon size={17} strokeWidth={1.6} className={isActive ? "text-gold-2" : ""} aria-hidden />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="m-3 tile p-3 text-xs">
        <p className="flex items-center gap-2 text-fog-2">
          <span className={`size-1.5 rounded-full ${supabaseConfigured ? "bg-teal" : "bg-fog/50"}`} aria-hidden />
          {supabaseConfigured ? "Base de datos conectada" : "Sin base de datos"}
        </p>
        <p className="mt-1 text-fog">Publicación: solo con tu aprobación</p>
        <button onClick={() => { setDemo(!demo); onNavigate?.(); }} aria-pressed={demo}
          className={`mt-3 flex w-full items-center justify-center gap-2 rounded-md border px-2 py-1.5 transition-colors ${demo ? "border-gold bg-gold/15 text-gold-2" : "border-line-strong text-fog-2 hover:text-paper"}`}>
          <FlaskConical size={14} aria-hidden />{demo ? "Salir del modo demo" : "Modo demo (1 año)"}
        </button>
        {session && (
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
            <span className="truncate text-fog-2" title={session.user.email}>{session.user.email}</span>
            <button aria-label="Cerrar sesión" title="Cerrar sesión" onClick={() => supabase?.auth.signOut()} className="rounded p-1 text-fog hover:text-paper"><LogOut size={14} /></button>
          </div>
        )}
      </div>
    </nav>
  );
}
