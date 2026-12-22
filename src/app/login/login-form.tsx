"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, type Session } from "@/lib/hooks";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/life-os/life-wheel";
import { cn } from "@/lib/utils";

type Step = "auth" | "verify" | "qr";

export function LoginForm({ qr, next, register }: { qr: string; next: string; register: boolean }) {
  const [step, setStep] = useState<Step>(qr ? "qr" : "auth");
  const [mode, setMode] = useState<"login" | "register">(register ? "register" : "login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [code, setCode] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [server, setServer] = useState<Session["server"]>({ demo: true, registration: true });

  useEffect(() => {
    api("/api/auth/session").then((s: Session) => {
      setServer(s.server);
      if (!s.server.registration) setMode("login");
      if (s.authenticated && !qr) window.location.replace(next);
    }).catch(() => {});
  }, [qr, next]);

  async function send(name: string, url: string, body: unknown) {
    setBusy(name);
    setError("");
    try {
      const res = await api(url, "POST", body);
      if (res.requiresVerification) setStep("verify");
      else return window.location.assign(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
    setBusy("");
  }

  const field = (key: keyof typeof form) => ({
    id: key,
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }),
    className: "h-11 bg-card",
  });
  const alert = error && <p role="alert" className="text-sm text-destructive">{error}</p>;

  return (
    <main className="relative flex min-h-dvh items-center justify-center bg-background px-5 py-12">
      <ThemeToggle className="absolute right-4 top-4 hover:bg-accent" />
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 inline-flex items-center gap-3 rounded">
          <Logo className="h-9 w-9" />
          <span className="font-display text-xl font-semibold tracking-tight">Life OS</span>
        </Link>

        {step === "qr" && (
          <>
            <h1 className="text-3xl font-semibold">Sign in on this device?</h1>
            <p className="mt-2 text-muted-foreground">You scanned a code from Life OS on another device. It works once.</p>
            <div className="mt-6 space-y-4">
              {alert}
              <Button className="h-11 w-full" disabled={!!busy} onClick={() => send("qr", "/api/auth/qr-login", { action: "confirm", token: qr })}>{busy ? "Signing in…" : "Sign in"}</Button>
              <Button variant="ghost" className="h-11 w-full" onClick={() => { setStep("auth"); setError(""); window.history.replaceState(null, "", "/login"); }}>Use a password instead</Button>
            </div>
          </>
        )}

        {step === "verify" && (
          <form onSubmit={(e) => { e.preventDefault(); send("verify", "/api/auth/verify", { token: code }); }}>
            <h1 className="text-3xl font-semibold">Enter your code</h1>
            <p className="mt-2 text-muted-foreground">Six digits from your authenticator app.</p>
            <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} aria-label="Six-digit code" inputMode="numeric" autoComplete="one-time-code" autoFocus className="mt-6 h-14 bg-card text-center font-mono text-2xl tracking-[0.3em] md:text-2xl" />
            <div className="mt-4 space-y-4">
              {alert}
              <Button type="submit" className="h-11 w-full" disabled={!!busy || code.length !== 6}>{busy ? "Checking…" : "Continue"}</Button>
              <Button type="button" variant="ghost" className="h-11 w-full" onClick={() => { setStep("auth"); setCode(""); setError(""); }}>Back</Button>
            </div>
          </form>
        )}

        {step === "auth" && (
          <>
            <h1 className="text-3xl font-semibold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
            {server.registration && (
              <p className="mt-2 text-muted-foreground">
                {mode === "login" ? "New here? " : "Already have one? "}
                <button type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }} className="font-medium text-primary underline underline-offset-4">
                  {mode === "login" ? "Create an account" : "Sign in"}
                </button>
              </p>
            )}
            <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); send("auth", `/api/auth/${mode}`, form); }}>
              {mode === "register" && <div className="space-y-1.5"><Label htmlFor="name">Name (optional)</Label><Input {...field("name")} autoComplete="name" /></div>}
              <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input {...field("email")} type="email" required autoComplete="email" /></div>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <Label htmlFor="password">Password</Label>
                  <button type="button" onClick={() => setShow(!show)} className="text-sm text-muted-foreground hover:text-foreground">{show ? "Hide" : "Show"}</button>
                </div>
                <Input {...field("password")} type={show ? "text" : "password"} required minLength={mode === "register" ? 8 : undefined} autoComplete={mode === "login" ? "current-password" : "new-password"} />
                {mode === "register" && <p className="text-sm text-muted-foreground">At least 8 characters.</p>}
              </div>
              {alert}
              <Button type="submit" className="h-11 w-full" disabled={!!busy}>{busy === "auth" ? "One moment…" : mode === "login" ? "Sign in" : "Create account"}</Button>
            </form>
            {server.demo && (
              <div className={cn("mt-6 border-t border-border pt-6")}>
                <Button variant="outline" className="h-11 w-full" disabled={!!busy} onClick={() => send("demo", "/api/auth/login", { demo: true })}>{busy === "demo" ? "Preparing the demo…" : "Try the demo"}</Button>
                <p className="mt-2 text-sm text-muted-foreground">Opens a shared account with sample data. Other visitors can see what you type there.</p>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
