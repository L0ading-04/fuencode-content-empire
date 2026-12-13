import { useState, type FormEvent } from "react";
import { Button } from "../components/ui/Button";
import { supabase } from "../lib/supabase";

const field = "w-full rounded-lg border border-line bg-coal-2 px-3 py-2.5 text-paper placeholder:text-fog/60 focus:border-gold/60 focus:outline-none";

export default function Login() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "bad" | "ok"; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true); setMsg(null);
    const { data, error } = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + window.location.pathname } });
    setBusy(false);
    if (error) {
      const text = error.message === "Invalid login credentials" ? "Email o contraseña incorrectos."
        : /fetch/i.test(error.message) ? "No se pudo conectar con el servidor. Revisa tu conexión." : error.message;
      return setMsg({ tone: "bad", text });
    }
    if (mode === "up" && !data.session) setMsg({ tone: "ok", text: "Te hemos enviado un email para confirmar la cuenta. Ábrelo y vuelve a entrar." });
  }

  return (
    <div className="grid min-h-full place-items-center px-5">
      <form onSubmit={submit} className="surface w-full max-w-sm p-7 animate-rise">
        <p className="font-display text-2xl">Fuencode<span className="text-gold">.</span></p>
        <p className="mt-1 mb-6 font-mono text-[10px] tracking-[0.28em] text-fog uppercase">Content Empire</p>
        <h1 className="mb-4 text-lg">{mode === "in" ? "Entrar" : "Crear acceso"}</h1>
        <label className="mb-3 block text-sm"><span className="mb-1.5 block text-fog-2">Email</span>
          <input className={field} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="mb-5 block text-sm"><span className="mb-1.5 block text-fog-2">Contraseña</span>
          <input className={field} type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {msg && <p role="status" className={`mb-4 text-sm ${msg.tone === "bad" ? "text-bad" : "text-teal"}`}>{msg.text}</p>}
        <Button type="submit" variant="gold" disabled={busy} className="w-full justify-center">{busy ? "Un momento…" : mode === "in" ? "Entrar" : "Crear acceso"}</Button>
        <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }} className="mt-4 w-full text-center text-sm text-fog hover:text-paper">
          {mode === "in" ? "¿Primera vez? Crear acceso" : "Ya tengo acceso"}
        </button>
      </form>
    </div>
  );
}
