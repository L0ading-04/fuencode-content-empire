import { LayoutDashboard, Users, Bot, Clapperboard, CalendarDays, LineChart, Wallet, Settings, type LucideIcon } from "lucide-react";

export interface NavItem {
  n: string;
  to: string;
  label: string;
  icon: LucideIcon;
}

export const NAV: NavItem[] = [
  { n: "01", to: "/", label: "Overview", icon: LayoutDashboard },
  { n: "02", to: "/accounts", label: "My Accounts", icon: Users },
  { n: "03", to: "/agents", label: "AI Agents", icon: Bot },
  { n: "04", to: "/studio", label: "Content Studio", icon: Clapperboard },
  { n: "05", to: "/calendar", label: "Content Calendar", icon: CalendarDays },
  { n: "06", to: "/analytics", label: "Analytics", icon: LineChart },
  { n: "07", to: "/revenue", label: "Revenue & Costs", icon: Wallet },
  { n: "08", to: "/settings", label: "Settings", icon: Settings },
];
