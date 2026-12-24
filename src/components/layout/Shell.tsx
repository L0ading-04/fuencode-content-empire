import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Menu, X, FlaskConical } from "lucide-react";
import { setDemo, useDemo } from "../../lib/demo";
import { Sidebar } from "./Sidebar";
import { LIBRARY_NAV } from "../../lib/nav";
import { inFolder } from "../../lib/library";
import { LibraryProvider, useLibrary } from "../../lib/useLibrary";
import { DemoToasts } from "../DemoToasts";
import { startLive, stopLive } from "../../lib/demoLive";

export function Shell() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const demo = useDemo();
  useEffect(() => { document.documentElement.scrollTop = 0; }, [pathname]);
  useEffect(() => {
    if (!demo) return;
    startLive();
    return () => stopLive();
  }, [demo]);
  return (
    <LibraryProvider refreshKey={pathname}>
    <div className="flex min-h-full">
      <div className="ambient" aria-hidden><i /><i /><i /></div>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-white/[0.07] bg-white/[0.025] backdrop-blur-2xl lg:block">
        <Sidebar />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-white/10 glass-strong animate-rise">
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <MobileBar open={open} onMenu={() => setOpen(!open)} />
        {demo && (
          <div role="status" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-gold/50 bg-gold px-4 py-2 text-sm font-semibold text-coal">
            <FlaskConical size={16} aria-hidden />
            MODO DEMO<span className="-ml-2 hidden sm:inline">· datos inventados que simulan un año de uso. No se guarda nada.</span>
            <button onClick={() => setDemo(false)} className="rounded-md border border-coal/40 px-2 py-0.5 hover:bg-coal/10">Salir del modo demo</button>
          </div>
        )}
        <main key={`${pathname}-${demo}`} className="mx-auto max-w-[1280px] px-4 pt-5 pb-24 sm:px-8 lg:pt-8">
          <Outlet />
        </main>
      </div>
      {demo && <DemoToasts />}
    </div>
    </LibraryProvider>
  );
}

/** Barra del móvil: las cuatro vistas de la biblioteca a un toque y el resto en el menú. */
function MobileBar({ open, onMenu }: { open: boolean; onMenu: () => void }) {
  const pending = inFolder(useLibrary().entries, "review").length;
  return (
    <div className="sticky top-0 z-30 flex items-center gap-1 border-b border-white/[0.07] bg-coal/85 px-2 py-2 backdrop-blur-xl lg:hidden">
      <div className="flex min-w-0 flex-1 justify-between" role="group" aria-label="Biblioteca">
        {LIBRARY_NAV.map(({ to, label, icon: Icon, count }) => (
          <NavLink key={to} to={to} end className={({ isActive }) => `relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-xs ${isActive ? "bg-white/[0.12] text-paper" : "text-fog-2"}`}>
            <Icon size={20} strokeWidth={1.8} aria-hidden />{label}
            {count === "review" && pending > 0 && <span className="num absolute top-0.5 left-1/2 ml-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#ff3b30] px-1 text-xs font-semibold text-white">{pending}</span>}
          </NavLink>
        ))}
      </div>
      <button aria-label={open ? "Cerrar menú" : "Abrir menú"} onClick={onMenu} className="rounded-xl p-2.5 text-fog-2 hover:text-paper">{open ? <X size={22} /> : <Menu size={22} />}</button>
    </div>
  );
}
