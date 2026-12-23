import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Menu, X, FlaskConical } from "lucide-react";
import { setDemo, useDemo } from "../../lib/demo";
import { Sidebar } from "./Sidebar";
import { DemoToasts } from "../DemoToasts";
import { startLive, stopLive } from "../../lib/demoLive";

export function Shell() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const demo = useDemo();
  useEffect(() => {
    if (!demo) return;
    startLive();
    return () => stopLive();
  }, [demo]);
  return (
    <div className="flex min-h-full">
      <div className="ambient" aria-hidden><i /><i /><i /></div>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-white/[0.07] bg-white/[0.025] backdrop-blur-2xl lg:block">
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
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.07] bg-coal/60 px-4 py-3 backdrop-blur-xl lg:hidden">
          <p className="font-display text-lg">Fuencode<span className="text-gold">.</span></p>
          <button aria-label={open ? "Cerrar menú" : "Abrir menú"} onClick={() => setOpen(!open)} className="rounded-md p-2 text-fog-2 hover:text-paper">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {demo && (
          <div role="status" className="sticky top-0 z-30 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-gold/50 bg-gold px-4 py-2 text-sm font-semibold text-coal">
            <FlaskConical size={16} aria-hidden />
            MODO DEMO<span className="-ml-2 hidden sm:inline">· datos inventados que simulan un año de uso. No se guarda nada.</span>
            <button onClick={() => setDemo(false)} className="rounded-md border border-coal/40 px-2 py-0.5 hover:bg-coal/10">Salir del modo demo</button>
          </div>
        )}
        <main key={`${pathname}-${demo}`} className="mx-auto max-w-[1280px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          <Outlet />
        </main>
      </div>
      {demo && <DemoToasts />}
    </div>
  );
}
