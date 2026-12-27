import { Bot, CalendarCheck2, CalendarDays, CircleCheckBig, Clapperboard, Clock3, FolderOpen, LayoutDashboard, LineChart, Settings, Users, Wallet, type LucideIcon } from "lucide-react";
import type { FolderState } from "./library";

export interface NavItem { to: string; label: string; icon: LucideIcon; count?: FolderState }

/** Lo que Thomas usa a diario: sus carpetas y lo que espera su aprobación. */
export const LIBRARY_NAV: NavItem[] = [
  { to: "/", label: "Mis vídeos", icon: FolderOpen },
  { to: "/por-aprobar", label: "Por aprobar", icon: Clock3, count: "review" },
  { to: "/programados", label: "Programados", icon: CalendarCheck2, count: "scheduled" },
  { to: "/publicados", label: "Publicados", icon: CircleCheckBig },
];

export const TOOLS_NAV: NavItem[] = [
  { to: "/resumen", label: "Resumen", icon: LayoutDashboard },
  { to: "/analytics", label: "Resultados", icon: LineChart },
  { to: "/revenue", label: "Ingresos y gastos", icon: Wallet },
  { to: "/calendar", label: "Calendario", icon: CalendarDays },
  { to: "/studio", label: "Estudio", icon: Clapperboard },
  { to: "/accounts", label: "Cuentas", icon: Users },
  { to: "/agents", label: "Agentes", icon: Bot },
  { to: "/settings", label: "Ajustes", icon: Settings },
];
