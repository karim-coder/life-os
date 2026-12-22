"use client";

import { useState } from "react";
import { addDays, nextMonday, startOfWeek } from "date-fns";
import { useCreateItem, useCreateReview, useDeleteReview, useInbox, useItems, useReviews, useUpdateReview } from "@/lib/hooks";
import { REVIEW_PROMPTS } from "@/lib/constants";
import { dayKey, daysFromToday, fmtDate, onDay } from "@/lib/dates";
import { notify, toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useLifeOS } from "@/store/life-os";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Icon } from "../icon";
import { EmptyState, PageHeader, SectionCard } from "../layout";
import { ENERGY, MOODS, ScalePicker } from "../mood-check-in";

type Kind = "daily" | "weekly";
const FIELDS = ["wins", "challenges", "learnings", "gratitude"] as const;
const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
const weekKey = (d: string | Date = new Date()) => dayKey(startOfWeek(new Date(d), { weekStartsOn: 1 }));

export function ReviewsView() {
  const [kind, setKind] = useState<Kind>("daily");
  const [editing, setEditing] = useState<any>(null);
  const { data, isLoading } = useReviews();
  const list = (data?.reviews ?? []).filter((r) => r.type === kind);
  const current = list.find((r) => (kind === "daily" ? dayKey(r.date) === dayKey() : weekKey(r.date) === weekKey()));
  const written = current && [...FIELDS, "notes"].some((f) => current[f]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reviews"
        subtitle="A few minutes to look back, and to choose what comes next."
        actions={!editing && !isLoading && <Button onClick={() => setEditing(current ?? {})}>{written ? "Edit" : "Write"} {kind === "daily" ? "today" : "this week"}</Button>}
      />
      {editing ? (
        <ReviewForm kind={(editing.type as Kind) ?? kind} review={editing} onDone={() => setEditing(null)} />
      ) : (
        <>
          <Tabs value={kind} onValueChange={(v) => setKind(v as Kind)}>
            <TabsList><TabsTrigger value="daily" className="px-4">Daily</TabsTrigger><TabsTrigger value="weekly" className="px-4">Weekly</TabsTrigger></TabsList>
          </Tabs>
          {isLoading ? (
            <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-16 rounded-lg" />)}</div>
          ) : !list.length ? (
            <EmptyState
              icon="NotebookPen"
              title={kind === "daily" ? "No daily reviews yet" : "No weekly reviews yet"}
              description={kind === "daily" ? "What went well, what did not, and one thing for tomorrow. Three minutes is plenty." : "Once a week, empty the inbox, see what you finished, and pick three things for next week."}
              action={{ label: "Write the first one", onClick: () => setEditing({}) }}
            />
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border bg-card">{list.map((r) => <Entry key={r.id} review={r} onEdit={() => setEditing(r)} />)}</div>
          )}
        </>
      )}
    </div>
  );
}

function ReviewForm({ kind, review, onDone }: { kind: Kind; review: any; onDone: () => void }) {
  const create = useCreateReview();
  const update = useUpdateReview();
  const addItem = useCreateItem();
  const setView = useLifeOS((s) => s.setView);
  const { data: inbox } = useInbox();
  const { data: finished } = useItems({ type: "task,milestone,goal", status: "done", orderBy: "updatedAt", order: "desc" });
  const prompts = REVIEW_PROMPTS[kind];
  const [form, setForm] = useState({
    wins: review.wins ?? "", challenges: review.challenges ?? "", learnings: review.learnings ?? "", gratitude: review.gratitude ?? "", notes: review.notes ?? "",
    priorities: [0, 1, 2].map((i) => review.priorities?.[i] ?? "") as string[],
    mood: review.mood ?? null as number | null, energy: review.energy ?? null as number | null,
  });
  const [asTasks, setAsTasks] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));

  const days = kind === "daily" ? 0 : 6;
  const done = (finished?.items ?? []).filter((i: any) => i.completedAt && -daysFromToday(i.completedAt) <= days);
  const waiting = inbox?.items.length ?? 0;
  const priorities = form.priorities.map((p) => p.trim()).filter(Boolean);
  const target = kind === "daily" ? addDays(new Date(), 1) : nextMonday(new Date());

  async function save() {
    setSaving(true);
    try {
      const body = { ...form, priorities, type: kind, status: "completed" };
      if (review.id) await update.mutateAsync({ id: review.id, ...body });
      else await create.mutateAsync({ ...body, date: new Date().toISOString() });
      if (asTasks) await Promise.all(priorities.map((title) => addItem.mutateAsync({ type: "task", status: "active", title, priority: 3, dueDate: onDay(target) })));
      notify.success("Review saved", asTasks && priorities.length ? `${priorities.length} ${priorities.length === 1 ? "task" : "tasks"} added for ${fmtDate(target, "EEEE")}` : undefined);
      onDone();
    } catch (e) {
      notify.error(message(e));
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <SectionCard className="sm:p-6">
        <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <div className="grid gap-5 sm:grid-cols-2">
            <ScalePicker label="Mood" options={MOODS} value={form.mood} onChange={(mood) => set({ mood })} />
            <ScalePicker label="Energy" options={ENERGY} value={form.energy} onChange={(energy) => set({ energy })} />
          </div>
          {FIELDS.map((f) => (
            <div key={f} className="space-y-1.5">
              <Label htmlFor={f} className="text-base">{prompts[f]}</Label>
              <Textarea id={f} rows={2} value={form[f]} onChange={(e) => set({ [f]: e.target.value })} />
            </div>
          ))}
          <fieldset>
            <legend className="mb-2 text-base font-medium">{prompts.priorities}</legend>
            <ol className="space-y-2">
              {form.priorities.map((p, i) => (
                <li key={i} className="flex items-center gap-3">
                  <span className="w-3 text-sm tabular-nums text-muted-foreground">{i + 1}</span>
                  <Input value={p} aria-label={`Priority ${i + 1}`} onChange={(e) => set({ priorities: form.priorities.map((x, j) => (j === i ? e.target.value : x)) })} />
                </li>
              ))}
            </ol>
            <label className="mt-3 flex items-center gap-2.5 text-sm">
              <input type="checkbox" className="size-4 accent-primary" checked={asTasks} onChange={(e) => setAsTasks(e.target.checked)} />
              Add these as tasks for {fmtDate(target, "EEEE")}
            </label>
          </fieldset>
          <div className="space-y-1.5"><Label htmlFor="notes" className="text-base">Anything else?</Label><Textarea id="notes" rows={3} value={form.notes} onChange={(e) => set({ notes: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save review"}</Button></div>
        </form>
      </SectionCard>
      <SectionCard title={kind === "daily" ? "Finished today" : "Finished this week"}>
        {done.length ? (
          <ul className="space-y-2 text-sm">{done.slice(0, 12).map((i: any) => <li key={i.id} className="flex gap-2.5"><Icon name="Check" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{i.title}</li>)}</ul>
        ) : <p className="text-sm text-muted-foreground">Nothing ticked off yet.</p>}
        {waiting > 0 && <button onClick={() => setView("inbox")} className="mt-4 text-sm font-medium text-primary hover:underline">{waiting} in the inbox to sort</button>}
      </SectionCard>
    </div>
  );
}

function Entry({ review: r, onEdit }: { review: any; onEdit: () => void }) {
  const [open, setOpen] = useState(false);
  const del = useDeleteReview();
  const mood = MOODS.find((m) => m.value === r.mood);
  const energy = ENERGY.find((e) => e.value === r.energy);
  const text = [...FIELDS, "notes"].filter((f) => r[f]);

  function remove() {
    toast(`Delete the review for ${fmtDate(r.date, "d MMMM")}?`, {
      action: { label: "Delete", onClick: () => del.mutate(r.id, { onSuccess: () => notify.success("Review deleted"), onError: (e) => notify.error(e.message) }) },
      cancel: { label: "Keep", onClick: () => {} },
    });
  }

  return (
    <article>
      <button aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-4 px-4 py-3.5 text-left sm:px-5">
        <Icon name={mood?.icon ?? "NotebookPen"} className={cn("h-6 w-6 shrink-0", mood ? "text-primary" : "text-muted-foreground")} aria-label={mood?.label} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{r.type === "weekly" ? `Week of ${fmtDate(startOfWeek(new Date(r.date), { weekStartsOn: 1 }), "d MMMM")}` : fmtDate(r.date, "EEEE d MMMM")}</span>
          <span className="block truncate text-sm text-muted-foreground">{r.wins || r.gratitude || [mood?.label, energy && `energy ${energy.label.toLowerCase()}`].filter(Boolean).join(", ")}</span>
        </span>
        <Icon name="ChevronDown" className={cn("shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-4 px-4 pb-5 sm:pl-[60px] sm:pr-5">
          {text.map((f) => <div key={f}><h3 className="text-sm text-muted-foreground">{f === "notes" ? "Notes" : REVIEW_PROMPTS[r.type as Kind][f as (typeof FIELDS)[number]]}</h3><p className="mt-0.5 max-w-prose whitespace-pre-wrap">{r[f]}</p></div>)}
          {r.priorities?.length > 0 && <div><h3 className="text-sm text-muted-foreground">Priorities</h3><ol className="mt-0.5 list-decimal pl-5">{r.priorities.map((p: string, i: number) => <li key={i}>{p}</li>)}</ol></div>}
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-auto text-sm text-muted-foreground">{[mood && `Mood ${mood.label.toLowerCase()}`, energy && `energy ${energy.label.toLowerCase()}`].filter(Boolean).join(", ")}</span>
            <Button size="sm" variant="outline" onClick={onEdit}>Edit</Button>
            <Button size="sm" variant="ghost" className="text-destructive" onClick={remove}>Delete</Button>
          </div>
        </div>
      )}
    </article>
  );
}
