import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MeloraNav } from "@/components/melora/MeloraNav";

const OWNER_EMAIL = "neurixdigitalsolution@gmail.com";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Studio Sign In — Melora Luxe" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mode, setMode] = useState<"sign_in" | "sign_up">("sign_in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      if (mode === "sign_up") {
        if (email.trim().toLowerCase() !== OWNER_EMAIL) {
          throw new Error("Sign up is restricted. Please contact the studio owner.");
        }
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/admin` },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      navigate({ to: "/admin" });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-obsidian text-ivory">
      <MeloraNav menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
      <section className="pt-32 md:pt-40 pb-24 px-4">
        <div className="mx-auto max-w-md rounded-3xl border border-ivory/12 bg-obsidian/60 p-8 md:p-10">
          <p className="text-[0.68rem] tracking-[0.4em] uppercase text-champagne/80 text-center">
            Studio Access
          </p>
          <h1 className="mt-3 text-center font-serif text-3xl md:text-4xl">
            {mode === "sign_in" ? "Sign in" : "Create studio account"}
          </h1>
          <form onSubmit={submit} className="mt-8 space-y-4">
            <input
              type="email"
              required
              placeholder="Email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl bg-obsidian/50 border border-ivory/15 px-4 py-3 text-sm focus:border-champagne focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Password"
              autoComplete={mode === "sign_in" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl bg-obsidian/50 border border-ivory/15 px-4 py-3 text-sm focus:border-champagne focus:outline-none"
            />
            {err && (
              <p className="text-sm text-red-300 border border-red-400/30 bg-red-900/10 rounded-md p-3">
                {err}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-champagne text-obsidian py-3 text-xs tracking-[0.3em] uppercase disabled:opacity-50"
            >
              {busy ? "…" : mode === "sign_in" ? "Sign in" : "Create account"}
            </button>
          </form>
          <button
            onClick={() => setMode((m) => (m === "sign_in" ? "sign_up" : "sign_in"))}
            className="mt-6 w-full text-center text-xs tracking-[0.2em] uppercase text-ivory/50 hover:text-champagne"
          >
            {mode === "sign_in" ? "First-time owner setup" : "Have an account? Sign in"}
          </button>
        </div>
      </section>
    </main>
  );
}
