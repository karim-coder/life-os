"use client";

import { useState } from "react";
import { useLifeOS } from "@/store/life-os";
import { useProjects, useProject, useCreateProject, useDeleteProject, useUpdateProject, useDomains } from "@/lib/hooks";
import { Icon } from "../icon";
import { PageHeader, SectionCard, EmptyState } from "../layout";
import { ItemCard } from "../item-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DOMAINS, ITEM_TYPE_MAP } from "@/lib/constants";
import { dayKey, fmtDate, smartDate } from "@/lib/dates";
import { QuickLine } from "../quick-line";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";

const COLORS = ["#9a5783", "#2ca962", "#b37601", "#128bac", "#6c5bc5", "#e56e73", "#3c77cc", "#7d8580"];
const ICONS = ["FolderKanban", "Plane", "Rocket", "HeartPulse", "BookOpen", "TrendingUp", "Target", "Palette", "Home", "GraduationCap"];

export function ProjectsView() {
  const { selectedProjectId, openProject, setView } = useLifeOS();
  const { data, isLoading } = useProjects();
  const [createOpen, setCreateOpen] = useState(false);
  const [filter, setFilter] = useState<"active" | "all">("active");

  const projects = (data?.projects || []).filter((p) => filter === "all" || p.status === "active");

  if (selectedProjectId) {
    return <ProjectDetail id={selectedProjectId} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        subtitle="Everything that belongs together: tasks, notes, journal entries, habits and money."
        actions={
          <div className="flex gap-2">
            <div className="flex gap-1 rounded-lg bg-muted p-1">
              {(["active", "all"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn("rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors", filter === f ? "bg-background" : "text-muted-foreground")}
                >
                  {f}
                </button>
              ))}
            </div>
            <Button onClick={() => setCreateOpen(true)} className="gap-1.5">
              <Icon name="Plus" className="h-4 w-4" /> New
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2">
                <div className="h-11 w-11 skeleton rounded-xl bg-muted/60" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-4 w-2/3 skeleton rounded bg-muted/60" />
                  <div className="h-2.5 w-1/3 skeleton rounded bg-muted/40" />
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                <div className="h-2.5 w-full skeleton rounded bg-muted/40" />
                <div className="h-2.5 w-4/5 skeleton rounded bg-muted/30" />
              </div>
              <div className="mt-4">
                <div className="mb-1 flex justify-between">
                  <div className="h-2.5 w-12 skeleton rounded bg-muted/40" />
                  <div className="h-2.5 w-8 skeleton rounded bg-muted/40" />
                </div>
                <div className="h-1.5 w-full skeleton rounded-full bg-muted/40" />
              </div>
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon="FolderPlus"
          title="No projects yet"
          description="A project gathers its tasks, notes, budget and deadline on one page."
          action={{ label: "Create project", onClick: () => setCreateOpen(true) }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <button key={p.id} onClick={() => openProject(p.id)} className="flex flex-col rounded-lg border border-border bg-card p-5 text-left hover:border-input">
              <Icon name={p.icon || "FolderKanban"} className="h-6 w-6" style={{ color: p.color }} />
              <h2 className="mt-3 text-lg font-semibold">{p.name}</h2>
              <p className="mb-5 mt-1 line-clamp-2 flex-1 text-sm text-muted-foreground">{p.description}</p>
              <ProgressBar value={p.progress} color={p.color} />
              <p className="mt-2 flex w-full justify-between text-sm text-muted-foreground">
                <span>{p.taskTotal ? `${p.taskDone} of ${p.taskTotal} tasks` : "No tasks yet"}</span>
                <span>{p.status !== "active" ? <span className="capitalize">{p.status}</span> : p.targetDate ? `Due ${fmtDate(p.targetDate, "d MMM yyyy")}` : ""}</span>
              </p>
            </button>
          ))}
        </div>
      )}

      {createOpen && <ProjectDialog onClose={() => setCreateOpen(false)} />}
    </div>
  );
}

function ProjectDetail({ id }: { id: string }) {
  const { setView, openItemDetail, openItemEditor } = useLifeOS();
  const { data, isLoading } = useProject(id);
  const del = useDeleteProject();
  const update = useUpdateProject();
  const [editing, setEditing] = useState(false);

  const setStatus = (status: string) => update.mutate({ id, status }, { onSuccess: () => notify.success(`Project ${status}`), onError: (e) => notify.error(e.message) });
  const remove = () => del.mutate(id, { onSuccess: () => { setView("projects"); notify.success("Project deleted"); }, onError: (e) => notify.error(e.message) });

  if (isLoading || !data) {
    return <div className="space-y-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-32 skeleton rounded-xl bg-muted/40" />)}</div>;
  }

  const { project, stats } = data;
  const byType = (data.byType ?? {}) as Record<string, any[]>;
  const tasks = (byType.task || []).sort((a, b) => (a.status === "done" ? 1 : 0) - (b.status === "done" ? 1 : 0) || (new Date(a.dueDate || 0).getTime() - new Date(b.dueDate || 0).getTime()));
  const notes = byType.note || [];
  const journals = (byType.journal || []).sort((a, b) => new Date(b.scheduledAt || b.createdAt).getTime() - new Date(a.scheduledAt || a.createdAt).getTime());
  const finances = byType.finance || [];
  const habits = byType.habit || [];
  const others = Object.entries(byType).filter(([t]) => !["task", "note", "journal", "finance", "habit"].includes(t)).flatMap(([, v]) => v);

  return (
    <div className="space-y-6">
      <header>
        <button onClick={() => setView("projects")} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <Icon name="ArrowLeft" /> Projects
        </button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="flex items-center gap-3 text-3xl font-semibold">
              <Icon name={project.icon || "FolderKanban"} className="h-7 w-7 shrink-0" style={{ color: project.color }} />
              {project.name}
            </h1>
            {project.description && <p className="mt-2 max-w-prose text-muted-foreground">{project.description}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Select value={project.status} onValueChange={setStatus}>
              <SelectTrigger className="h-8 w-32" aria-label="Project status"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["active", "paused", "completed", "archived"].map((v) => <SelectItem key={v} value={v} className="capitalize">{v[0].toUpperCase() + v.slice(1)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}><Icon name="Pencil" /> Edit</Button>
            <AlertDialog>
              <AlertDialogTrigger asChild><Button variant="outline" size="sm" aria-label="Delete project"><Icon name="Trash2" /></Button></AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete {project.name}?</AlertDialogTitle>
                  <AlertDialogDescription>Its {stats.total} items stay in Life OS, without a project. This can&apos;t be undone.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={remove}>Delete project</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
        <div className="mt-6"><ProgressBar value={project.progress} color={project.color} /></div>
        <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
          <span>{stats.tasksDone} of {stats.tasksActive + stats.tasksDone} tasks done</span>
          {project.targetDate && <span>Due {fmtDate(project.targetDate, "d MMM yyyy")} ({smartDate(project.targetDate).toLowerCase()})</span>}
          {(stats.income > 0 || stats.expense > 0) && <span>${stats.expense.toLocaleString()} spent, ${stats.income.toLocaleString()} in</span>}
        </p>
      </header>
      {editing && <ProjectDialog project={project} onClose={() => setEditing(false)} />}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Tasks */}
        <div className="space-y-6 lg:col-span-2">
          <SectionCard title="Tasks" icon="CheckSquare" action={<Button variant="ghost" size="sm" onClick={() => openItemEditor({ type: "task", projectId: id })}><Icon name="Plus" className="mr-1 h-3.5 w-3.5" />Add</Button>}>
            <div className="mb-4"><QuickLine defaults={{ projectId: id, domainId: project.domainId }} /></div>
            {tasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No tasks yet.</p>
            ) : (
              <div className="space-y-2">
                {tasks.map((t) => <ItemCard key={t.id} item={t} onClick={() => openItemDetail(t.id)} />)}
              </div>
            )}
          </SectionCard>

          {notes.length > 0 && (
            <SectionCard title="Notes" icon="StickyNote">
              <div className="space-y-2">
                {notes.map((n) => <ItemCard key={n.id} item={n} onClick={() => openItemDetail(n.id)} />)}
              </div>
            </SectionCard>
          )}

          {others.length > 0 && (
            <SectionCard title="More" icon="Layers">
              <div className="space-y-2">
                {others.map((o) => <ItemCard key={o.id} item={o} onClick={() => openItemDetail(o.id)} />)}
              </div>
            </SectionCard>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {finances.length > 0 && (
            <SectionCard title="Budget" icon="Wallet">
              <div className="space-y-2">
                {finances.map((f) => <ItemCard key={f.id} item={f} onClick={() => openItemDetail(f.id)} />)}
              </div>
            </SectionCard>
          )}

          {journals.length > 0 && (
            <SectionCard title="Journal" icon="BookHeart">
              <div className="max-h-80 space-y-2 overflow-y-auto">
                {journals.map((j) => (
                  <button key={j.id} onClick={() => openItemDetail(j.id)} className="w-full rounded-lg border border-border p-3 text-left hover:bg-muted/40">
                    <p className="text-xs text-muted-foreground">{fmtDate(j.scheduledAt || j.createdAt, "d MMM, p")}</p>
                    <p className="mt-0.5 text-sm font-medium">{j.title}</p>
                    {j.content && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{j.content}</p>}
                  </button>
                ))}
              </div>
            </SectionCard>
          )}

          {habits.length > 0 && (
            <SectionCard title="Habits" icon="Repeat">
              <div className="space-y-2">
                {habits.map((h) => <ItemCard key={h.id} item={h} onClick={() => openItemDetail(h.id)} />)}
              </div>
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  );
}

function ProgressBar({ value, color }: { value: number; color: string }) {
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label="Progress">
      <span className="block h-full rounded-full" style={{ width: `${value}%`, background: color }} />
    </span>
  );
}

function ProjectDialog({ project, onClose }: { project?: any; onClose: () => void }) {
  const create = useCreateProject();
  const update = useUpdateProject();
  const openProject = useLifeOS((s) => s.openProject);
  const { data: domData } = useDomains();
  const domains = domData?.domains || [];
  const [form, setForm] = useState({
    name: project?.name ?? "",
    description: project?.description ?? "",
    color: project?.color ?? COLORS[0],
    icon: project?.icon ?? ICONS[0],
    domainId: project?.domainId ?? "",
    targetDate: project?.targetDate ? dayKey(project.targetDate) : "",
  });

  async function save() {
    if (!form.name.trim()) return notify.error("Give the project a name");
    const body = {
      ...form,
      domainId: form.domainId || null,
      targetDate: form.targetDate ? new Date(`${form.targetDate}T12:00`).toISOString() : null,
    };
    try {
      if (project) await update.mutateAsync({ id: project.id, ...body });
      else openProject((await create.mutateAsync(body)).id);
      notify.success(project ? "Project saved" : "Project created");
      onClose();
    } catch (e) {
      notify.error(e instanceof Error ? e.message : "Could not save the project");
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{project ? "Edit project" : "New project"}</DialogTitle>
          <DialogDescription>One page for everything that belongs together.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div>
            <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">Name</Label>
            <Input autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Japan trip" />
          </div>
          <div>
            <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">Description</Label>
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">Life domain</Label>
              <Select value={form.domainId || "none"} onValueChange={(value) => setForm({ ...form, domainId: value === "none" ? "" : value })}>
                <SelectTrigger>
                  <SelectValue placeholder="No domain" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No domain</SelectItem>
                  {domains.map((domain: any) => (
                    <SelectItem key={domain.id} value={domain.id}>
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ background: domain.color }} />
                        {domain.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">Target date</Label>
              <Input type="date" value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} />
            </div>
          </div>
          <div>
            <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">Color</Label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Colour ${c}`}
                  aria-pressed={form.color === c}
                  onClick={() => setForm({ ...form, color: c })}
                  className={cn("h-7 w-7 rounded-full transition-colors", form.color === c && "ring-2 ring-offset-2 ring-offset-background")}
                  style={{ background: c, ...(form.color === c ? { boxShadow: `0 0 0 2px ${c}` } : {}) }}
                />
              ))}
            </div>
          </div>
          <div>
            <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">Icon</Label>
            <div className="flex flex-wrap gap-2">
              {ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  aria-label={ic}
                  aria-pressed={form.icon === ic}
                  onClick={() => setForm({ ...form, icon: ic })}
                  className={cn("flex h-9 w-9 items-center justify-center rounded-lg border transition-colors", form.icon === ic ? "border-foreground" : "border-border hover:bg-muted")}
                  style={form.icon === ic ? { background: `${form.color}1a`, color: form.color, borderColor: form.color } : {}}
                >
                  <Icon name={ic} className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={create.isPending || update.isPending}>{project ? "Save" : "Create project"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
