import { Route, Routes } from "react-router-dom";
import { Shell } from "./components/layout/Shell";
import Overview from "./pages/Overview";
import Accounts from "./pages/Accounts";
import AccountDetail from "./pages/AccountDetail";
import Agents from "./pages/Agents";
import Studio from "./pages/Studio";
import Calendar from "./pages/Calendar";
import Analytics from "./pages/Analytics";
import Revenue from "./pages/Revenue";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import { useAuth } from "./lib/auth";
import { supabaseConfigured } from "./lib/supabase";

export default function App() {
  const { session, loading } = useAuth();
  // Con base de datos configurada, todo exige sesión iniciada.
  if (supabaseConfigured && loading) return null;
  if (supabaseConfigured && !session) return <Login />;
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Overview />} />
        <Route path="accounts" element={<Accounts />} />
        <Route path="accounts/:id" element={<AccountDetail />} />
        <Route path="agents" element={<Agents />} />
        <Route path="studio" element={<Studio />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="revenue" element={<Revenue />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
