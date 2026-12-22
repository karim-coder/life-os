"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { useTheme } from "next-themes";
import { useQueryClient } from "@tanstack/react-query";
import { api, useSession } from "@/lib/hooks";
import { notify } from "@/lib/toast";
import { Icon } from "../icon";
import { PageHeader, SectionCard } from "../layout";
import { requestNotificationPermission, sendNotification } from "../notifications";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

type Confirm = {
  title: string;
  description: string;
  action: string;
  password?: boolean;
  run: (password: string) => Promise<void>;
};

const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
const download = (path: string) => {
  const a = document.createElement("a");
  a.href = path;
  a.download = "";
  a.click();
};

export function SettingsView() {
  const { data: session } = useSession();
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const isDemo = !!session?.isDemo;

  if (!session) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading settings">
        <PageHeader title="Settings" />
        {[0, 1, 2].map((i) => <div key={i} className="skeleton h-44 rounded-lg" />)}
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Settings" subtitle={session.email} />
      {isDemo && (
        <p className="rounded-lg border border-border bg-muted p-4 text-sm">
          You&apos;re in the shared demo. Change anything you like in the app; the sample data is rebuilt every day.
          Account settings are switched off here.
        </p>
      )}
      <Profile name={session.name || ""} email={session.email!} disabled={isDemo} />
      <Security enabled={!!session.twoFactor} disabled={isDemo} ask={setConfirm} />
      <Appearance />
      <AiSettings disabled={isDemo} />
      <Data disabled={isDemo} ask={setConfirm} />
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}

function Row({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-sm font-medium">{title}</p>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

function Field({ id, label, ...props }: { id: string; label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...props} />
    </div>
  );
}

function Profile({ name: saved, email, disabled }: { name: string; email: string; disabled: boolean }) {
  const qc = useQueryClient();
  const [name, setName] = useState(saved);
  return (
    <SectionCard title="Profile">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api("/api/auth/profile", "PATCH", { name });
            await qc.invalidateQueries({ queryKey: ["session"] });
            notify.success("Name saved");
          } catch (err) {
            notify.error(errorText(err));
          }
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="name" label="Name" value={name} disabled={disabled} autoComplete="name" onChange={(e) => setName(e.target.value)} />
          <Field id="email" label="Email" value={email} disabled />
        </div>
        <Button type="submit" size="sm" disabled={disabled || name === saved}>Save name</Button>
      </form>
    </SectionCard>
  );
}

function Security({ enabled, disabled, ask }: { enabled: boolean; disabled: boolean; ask: (c: Confirm) => void }) {
  const qc = useQueryClient();
  const [setup, setSetup] = useState<{ qr: string; manualEntry: string } | null>(null);
  const [code, setCode] = useState("");
  const [changing, setChanging] = useState(false);
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [loginQr, setLoginQr] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["session"] });

  async function begin() {
    try {
      const data = await api("/api/auth/setup-2fa", "POST", {});
      setSetup({ qr: await QRCode.toDataURL(data.otpauthUrl, { width: 200, margin: 1 }), manualEntry: data.manualEntry });
    } catch (e) {
      notify.error(errorText(e));
    }
  }

  async function finish(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/api/auth/setup-2fa", "POST", { action: "confirm", token: code });
      setSetup(null);
      setCode("");
      await refresh();
      notify.success("Two-factor authentication is on");
    } catch (err) {
      notify.error(errorText(err));
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/api/auth/profile", "PATCH", passwords);
      setChanging(false);
      setPasswords({ currentPassword: "", newPassword: "" });
      notify.success("Password changed", "Your other devices have been signed out.");
    } catch (err) {
      notify.error(errorText(err));
    }
  }

  // Watch the code only while its dialog is open.
  const [loginToken, setLoginToken] = useState("");
  useEffect(() => {
    if (!loginToken) return;
    const timer = setInterval(async () => {
      try {
        const { confirmed, expired } = await api(`/api/auth/qr-login?token=${loginToken}`);
        if (!confirmed && !expired) return;
        setLoginToken("");
        if (confirmed) notify.success("Signed in on your other device");
        else notify.info("That code expired", "Generate a new one to try again.");
      } catch {
        // offline for a moment; the next tick tries again
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [loginToken]);

  async function showLoginCode() {
    try {
      const { token, qrUrl } = await api("/api/auth/qr-login", "POST", {});
      setLoginQr(await QRCode.toDataURL(qrUrl, { width: 260, margin: 1 }));
      setLoginToken(token);
    } catch (e) {
      notify.error(errorText(e));
    }
  }

  return (
    <SectionCard title="Security">
      <Row title="Password" description="Changing it signs out your other devices.">
        <Button size="sm" variant="outline" disabled={disabled} onClick={() => setChanging((v) => !v)}>Change password</Button>
      </Row>
      {changing && (
        <form onSubmit={changePassword} className="mb-3 space-y-4 rounded-lg bg-muted p-4">
          <Field id="current-password" label="Current password" type="password" required autoComplete="current-password" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />
          <Field id="new-password" label="New password (at least 8 characters)" type="password" required minLength={8} autoComplete="new-password" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} />
          <Button size="sm" type="submit">Change password</Button>
        </form>
      )}

      <Row title="Two-factor authentication" description={enabled ? "On. You need a code from your phone to sign in." : "Ask for a code from an authenticator app when you sign in."}>
        {enabled ? (
          <Button
            size="sm" variant="outline" disabled={disabled}
            onClick={() => ask({
              title: "Turn off two-factor authentication?",
              description: "Your account will be protected by your password only.",
              action: "Turn off", password: true,
              run: async (password) => { await api("/api/auth/disable-2fa", "POST", { password }); await refresh(); notify.success("Two-factor authentication is off"); },
            })}
          >Turn off</Button>
        ) : (
          <Button size="sm" variant="outline" disabled={disabled || !!setup} onClick={begin}>Set up</Button>
        )}
      </Row>
      {setup && (
        <form onSubmit={finish} className="mb-3 flex flex-wrap gap-5 rounded-lg bg-muted p-4">
          <img src={setup.qr} alt="QR code for your authenticator app" width={160} height={160} className="rounded-md" />
          <div className="min-w-0 flex-1 basis-56 space-y-3">
            <p className="text-sm">Scan this with your authenticator app, or type this key:</p>
            <code className="block text-xs break-words">{setup.manualEntry}</code>
            <Field id="totp" label="6-digit code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
            <div className="flex gap-2">
              <Button size="sm" type="submit" disabled={code.length !== 6}>Turn on</Button>
              <Button size="sm" type="button" variant="ghost" onClick={() => setSetup(null)}>Cancel</Button>
            </div>
          </div>
        </form>
      )}

      <Row title="Sign in on another device" description="Show a code to scan with your phone. It works once, for 5 minutes.">
        <Button size="sm" variant="outline" disabled={disabled} onClick={showLoginCode}>Show code</Button>
      </Row>
      <Dialog open={!!loginToken} onOpenChange={(open) => !open && setLoginToken("")}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Scan with your phone&apos;s camera</DialogTitle>
            <DialogDescription>Anyone who scans this code gets into your account, so keep it to yourself.</DialogDescription>
          </DialogHeader>
          {loginQr && <img src={loginQr} alt="Sign-in QR code" width={260} height={260} className="mx-auto rounded-md" />}
        </DialogContent>
      </Dialog>
    </SectionCard>
  );
}

function Appearance() {
  const { theme = "system", setTheme } = useTheme();
  return (
    <SectionCard title="Appearance and alerts">
      <Row title="Theme">
        <Select value={theme} onValueChange={setTheme}>
          <SelectTrigger className="w-40" aria-label="Theme"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="system">Match system</SelectItem>
            <SelectItem value="light">Light</SelectItem>
            <SelectItem value="dark">Dark</SelectItem>
          </SelectContent>
        </Select>
      </Row>
      <Row title="Browser notifications" description="Overdue tasks and finished focus sessions, while Life OS is open.">
        <Button
          size="sm" variant="outline"
          onClick={async () => {
            if (await requestNotificationPermission()) {
              notify.success("Notifications are on");
              sendNotification("Life OS", "This is what a notification looks like.");
            } else notify.error("Your browser is blocking notifications", "Allow them for this site in your browser settings.");
          }}
        >Turn on</Button>
      </Row>
    </SectionCard>
  );
}

function AiSettings({ disabled }: { disabled: boolean }) {
  const [prefs, setPrefs] = useState<any>(null);
  const [draft, setDraft] = useState({ aiApiKey: "", aiBaseUrl: "", aiModel: "" });

  useEffect(() => {
    api("/api/preferences").then((p) => {
      setPrefs(p);
      setDraft({ aiApiKey: "", aiBaseUrl: p.aiBaseUrl, aiModel: p.aiModel });
    }).catch((e) => notify.error(errorText(e)));
  }, []);

  async function save(patch: Record<string, unknown>, message = "Saved") {
    try {
      setPrefs(await api("/api/preferences", "PATCH", patch));
      notify.success(message);
    } catch (e) {
      notify.error(errorText(e));
    }
  }

  if (!prefs) return <div className="skeleton h-32 rounded-lg" />;
  const custom = prefs.aiProvider !== "z-ai-sdk";
  return (
    <SectionCard title="AI">
      <Row title="Sort my inbox with AI" description="Suggests a type, domain and project for each item. Your inbox text is sent to the provider you choose.">
        <Switch aria-label="Sort my inbox with AI" disabled={disabled} checked={prefs.aiEnabled && prefs.aiSmartInbox} onCheckedChange={(on) => save({ aiEnabled: on, aiSmartInbox: on })} />
      </Row>
      {prefs.aiEnabled && (
        <Row title="Provider">
          <Select value={prefs.aiProvider} disabled={disabled} onValueChange={(aiProvider) => save({ aiProvider })}>
            <SelectTrigger className="w-60" aria-label="AI provider"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="z-ai-sdk">Z.AI (config file on the server)</SelectItem>
              <SelectItem value="openai-compatible">OpenAI-compatible API</SelectItem>
              <SelectItem value="custom">Custom endpoint</SelectItem>
            </SelectContent>
          </Select>
        </Row>
      )}
      {prefs.aiEnabled && custom && (
        <form
          className="space-y-4 rounded-lg bg-muted p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const { aiApiKey, ...rest } = draft;
            save(aiApiKey ? draft : rest, "AI provider saved").then(() => setDraft((d) => ({ ...d, aiApiKey: "" })));
          }}
        >
          <Field id="ai-key" label="API key" type="password" autoComplete="off" placeholder={prefs.hasApiKey ? "A key is saved. Type to replace it." : ""} value={draft.aiApiKey} onChange={(e) => setDraft({ ...draft, aiApiKey: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="ai-url" label="Base URL" placeholder="https://api.openai.com/v1" value={draft.aiBaseUrl} onChange={(e) => setDraft({ ...draft, aiBaseUrl: e.target.value })} />
            <Field id="ai-model" label="Model" placeholder="gpt-4o-mini" value={draft.aiModel} onChange={(e) => setDraft({ ...draft, aiModel: e.target.value })} />
          </div>
          <Button size="sm" type="submit" disabled={disabled}>Save provider</Button>
        </form>
      )}
    </SectionCard>
  );
}

function Data({ disabled, ask }: { disabled: boolean; ask: (c: Confirm) => void }) {
  const qc = useQueryClient();
  const file = useRef<HTMLInputElement>(null);

  async function saveBackup() {
    try {
      const blob = new Blob([JSON.stringify(await api("/api/backup"), null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `lifeos-backup-${new Date().toLocaleDateString("en-CA")}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      notify.error(errorText(e));
    }
  }

  async function chooseBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0];
    e.target.value = "";
    if (!chosen) return;
    let data: any;
    try {
      data = JSON.parse(await chosen.text());
    } catch {
      notify.error("That file isn't a Life OS backup");
      return;
    }
    ask({
      title: "Replace your data with this backup?",
      description: `${chosen.name} has ${data.items?.length ?? 0} items and ${data.projects?.length ?? 0} projects. Everything in your account now will be replaced.`,
      action: "Replace my data",
      run: async () => {
        await api("/api/backup", "POST", data);
        await qc.invalidateQueries();
        notify.success("Backup restored");
      },
    });
  }

  return (
    <SectionCard title="Your data">
      <Row title="Full backup" description="One JSON file with everything, ready to restore here or on your own server.">
        <Button size="sm" variant="outline" onClick={saveBackup}><Icon name="Download" /> Download</Button>
        <Button size="sm" variant="outline" disabled={disabled} onClick={() => file.current?.click()}><Icon name="Upload" /> Restore</Button>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={chooseBackup} />
      </Row>
      <Row title="Export" description="Take a copy to a spreadsheet, calendar or notes app.">
        <Button size="sm" variant="outline" onClick={() => download("/api/export?type=items")}>CSV</Button>
        <Button size="sm" variant="outline" onClick={() => download("/api/export?type=calendar")}>Calendar (.ics)</Button>
        <Button size="sm" variant="outline" onClick={() => download("/api/export?type=markdown")}>Markdown</Button>
      </Row>
      <Row title="Sample data" description="Fills an empty account so you can look around.">
        <Button
          size="sm" variant="outline" disabled={disabled}
          onClick={async () => {
            try {
              await api("/api/seed", "POST");
              await qc.invalidateQueries();
              notify.success("Sample data added");
            } catch (e) {
              notify.error(errorText(e));
            }
          }}
        >Add sample data</Button>
      </Row>
      <Row title="Erase everything" description="Deletes your items, projects, reviews and tags, and keeps your account.">
        <Button
          size="sm" variant="outline" className="text-destructive" disabled={disabled}
          onClick={() => ask({
            title: "Erase all your data?",
            description: "This can't be undone. Download a backup first if you might want any of it.",
            action: "Erase my data",
            run: async () => { await api("/api/seed", "DELETE"); await qc.invalidateQueries(); notify.success("Your data has been erased"); },
          })}
        >Erase data</Button>
      </Row>
      <Row title="Delete account" description="Removes your account and everything in it.">
        <Button
          size="sm" variant="outline" className="text-destructive" disabled={disabled}
          onClick={() => ask({
            title: "Delete your account?",
            description: "Your account and all of its data are deleted right away. This can't be undone.",
            action: "Delete account", password: true,
            run: async (password) => { await api("/api/auth/profile", "DELETE", { password }); window.location.href = "/"; },
          })}
        >Delete account</Button>
      </Row>
    </SectionCard>
  );
}

function ConfirmDialog({ confirm, onClose }: { confirm: Confirm | null; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => { setPassword(""); onClose(); };
  return (
    <Dialog open={!!confirm} onOpenChange={(open) => !open && !busy && close()}>
      <DialogContent className="max-w-md">
        {confirm && (
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                await confirm.run(password);
                close();
              } catch (err) {
                notify.error(errorText(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            <DialogHeader>
              <DialogTitle>{confirm.title}</DialogTitle>
              <DialogDescription>{confirm.description}</DialogDescription>
            </DialogHeader>
            {confirm.password && (
              <Field id="confirm-password" label="Your password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            )}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={close} disabled={busy}>Cancel</Button>
              <Button type="submit" variant="destructive" disabled={busy}>{busy ? "Working…" : confirm.action}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
