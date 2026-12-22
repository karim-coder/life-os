"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useLifeOS } from "@/store/life-os";
import { useCreateLink, useDeleteItem, useDeleteLink, useItem, useItems, useUpdateItem } from "@/lib/hooks";
import { DOMAIN_MAP, ITEM_TYPE_MAP, PRIORITY_META, STATUS_META, type ItemStatus } from "@/lib/constants";
import { dateColor, dayKey, fmtDate, onDay, smartDate } from "@/lib/dates";
import { currentStreak, habitDay } from "@/lib/days";
import { notify, toast } from "@/lib/toast";
import { useComplete } from "@/lib/complete";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";
import { WhenMenu } from "./when-menu";
import { YearGrid, useTick } from "./views/habits-view";

const attempt = (action: () => Promise<unknown>) => action().catch((e: Error) => notify.error(e.message));
const typeOf = (type: string) => ITEM_TYPE_MAP[type] ?? { icon: "Circle", color: "#7d8580", name: type };
const swatch = (color?: string) => <span className="size-2.5 rounded-[3px]" style={{ background: color }} />;

export function ItemDetailSheet() {
  const { itemDetailId, closeItemDetail, openItemEditor } = useLifeOS();
  const { data: item, error } = useItem(itemDetailId);
  const { setDone } = useComplete();
  const del = useDeleteItem();
  const done = item?.status === "done";

  function remove() {
    toast(`Delete “${item.title}”?`, {
      description: "Its links go too. This cannot be undone.",
      action: {
        label: "Delete",
        onClick: () => attempt(async () => {
          await del.mutateAsync(item.id);
          closeItemDetail();
          notify.success("Deleted");
        }),
      },
      cancel: { label: "Keep", onClick: () => {} },
    });
  }

  return (
    <Sheet open={!!itemDetailId} onOpenChange={(open) => !open && closeItemDetail()}>
      <SheetContent className="w-full gap-0 p-0 sm:max-w-[540px]">
        {!item ? (
          <div className="space-y-4 p-6" aria-busy={!error}>
            <SheetTitle className={error ? "" : "sr-only"}>{error ? "This item is gone" : "Loading"}</SheetTitle>
            <SheetDescription className={error ? "" : "sr-only"}>{error ? "It may have been deleted, or it belongs to another account." : "Loading item"}</SheetDescription>
            {!error && <><div className="skeleton h-8 w-2/3 rounded" /><div className="skeleton h-24 rounded-lg" /><div className="skeleton h-40 rounded-lg" /></>}
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 space-y-7 overflow-y-auto px-5 pb-8 pt-6 sm:px-7">
              <header className="pr-8">
                <p className="mb-1.5 flex items-center gap-1.5 text-sm text-muted-foreground"><Icon name={typeOf(item.type).icon} style={{ color: typeOf(item.type).color }} />{typeOf(item.type).name}</p>
                <SheetTitle className={cn("text-2xl font-semibold break-words", done && "text-muted-foreground line-through")}>{item.title}</SheetTitle>
                <SheetDescription className="sr-only">Details, notes and links</SheetDescription>
              </header>
              <Facts item={item} />
              {item.type === "habit" && <Habit item={item} />}
              {item.type === "bookmark" && item.metadata?.totalPages > 0 && <Pages key={item.metadata.currentPage} item={item} />}
              <Notes key={item.id} item={item} />
              <Links item={item} />
              <p className="text-sm text-muted-foreground">Added {fmtDate(item.createdAt, "d MMM yyyy")}, changed {smartDate(item.updatedAt).toLowerCase()}</p>
            </div>
            <footer className="flex items-center gap-2 border-t border-border px-5 py-3 sm:px-7">
              {(typeOf(item.type).completable || ["goal", "bookmark", "idea"].includes(item.type)) && (
                <Button size="sm" variant={done ? "outline" : "default"} onClick={() => setDone(item, !done)}><Icon name={done ? "RotateCcw" : "Check"} />{done ? "Reopen" : "Mark done"}</Button>
              )}
              <Button size="sm" variant="outline" onClick={() => { openItemEditor(item); closeItemDetail(); }}><Icon name="Pencil" /> Edit</Button>
              <Button size="icon" variant="ghost" className="ml-auto size-8 text-destructive" aria-label="Delete" onClick={remove}><Icon name="Trash2" /></Button>
            </footer>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-9 items-center gap-4 py-1.5">
      <dt className="w-24 shrink-0 text-muted-foreground">{name}</dt>
      <dd className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 break-words">{children}</dd>
    </div>
  );
}

const LABELS: Record<string, string> = {
  dose: "Dose", frequency: "How often", trigger: "Trigger", measure: "Measure", category: "Category", location: "Where", cadence: "How often",
  relationship: "Relationship", phone: "Phone", email: "Email", author: "By", medium: "Kind", company: "Company",
};
/** Shown on their own line, or only useful to the app itself. */
const HANDLED = new Set(["kind", "amount", "current", "recurring", "rating", "url", "currentPage", "totalPages", "status", "birthday", "lastContact", "severity", "streak", "target", "unit", "snoozedUntil", "mood", "completedCount"]);

function Facts({ item }: { item: any }) {
  const update = useUpdateItem();
  const m = item.metadata ?? {};
  const domain = DOMAIN_MAP[item.domain?.key];
  const patch = (body: Record<string, unknown>) => attempt(() => update.mutateAsync({ id: item.id, ...body }));
  const dollars = (n: unknown) => `$${Number(n || 0).toLocaleString()}`;
  // Items can come from an import, so only ordinary web links become links.
  const url = /^https?:\/\//i.test(m.url ?? "") ? m.url : null;
  const other = Object.entries(m).filter(([k, v]) => !HANDLED.has(k) && v != null && v !== "" && typeof v !== "object");

  return (
    <dl className="divide-y divide-border border-y border-border text-sm">
      {item.status !== "active" && (
        <Fact name="Status">
          {STATUS_META[item.status as ItemStatus]?.name ?? item.status}
          {item.status === "snoozed" && m.snoozedUntil && <span className="text-muted-foreground">back {smartDate(m.snoozedUntil).toLowerCase()}</span>}
          {item.status === "done" && item.completedAt && <span className="text-muted-foreground">{smartDate(item.completedAt).toLowerCase()}</span>}
          {["inbox", "snoozed", "archived"].includes(item.status) && <button className="font-medium text-primary hover:underline" onClick={() => patch({ status: "active" })}>{item.status === "inbox" ? "Move out of inbox" : "Bring back"}</button>}
        </Fact>
      )}
      {(item.dueDate || typeOf(item.type).completable) && (
        <Fact name="Due">
          <WhenMenu allowNone onPick={(day) => patch({ dueDate: day ? onDay(day, item.dueDate) : null })}>
            <button className={cn("rounded font-medium underline decoration-border underline-offset-4 hover:decoration-current", item.status !== "done" && dateColor(item.dueDate))}>
              {item.dueDate ? `${smartDate(item.dueDate)}, ${fmtDate(item.dueDate, "d MMM, HH:mm")}` : "Pick a day"}
            </button>
          </WhenMenu>
          {m.recurring && m.recurring !== "one-time" && <span className="flex items-center gap-1.5 text-muted-foreground"><Icon name="Repeat" className="h-3.5 w-3.5" />{m.recurring === "weekdays" ? "every weekday" : m.recurring}</span>}
        </Fact>
      )}
      {item.scheduledAt && <Fact name="When">{fmtDate(item.scheduledAt, "EEEE d MMM yyyy, HH:mm")}</Fact>}
      {item.type === "finance" && m.amount != null && (
        <Fact name={m.kind === "goal" ? "Saved" : m.kind === "income" ? "Coming in" : "Going out"}>
          <span className="font-display text-lg font-semibold tabular-nums">{m.kind === "goal" ? `${dollars(m.current)} of ${dollars(m.amount)}` : dollars(m.amount)}</span>
        </Fact>
      )}
      {domain && <Fact name="Domain">{swatch(domain.color)}{domain.name}</Fact>}
      {item.project && <Fact name="Project"><button className="flex items-center gap-2 hover:underline" onClick={() => useLifeOS.getState().openProject(item.project.id)}>{swatch(item.project.color)}{item.project.name}</button></Fact>}
      {item.priority > 0 && <Fact name="Priority"><Icon name="Flag" style={{ color: PRIORITY_META[item.priority]?.color }} />{PRIORITY_META[item.priority]?.name}</Fact>}
      {m.severity > 0 && <Fact name="Severity">{m.severity} of 5</Fact>}
      {m.rating > 0 && <Fact name="Rating"><span className="flex gap-0.5" role="img" aria-label={`${m.rating} of 5 stars`}>{[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="Star" className={n <= m.rating ? "fill-now-fill text-now-fill" : "text-muted-foreground"} />)}</span></Fact>}
      {m.birthday && <Fact name="Birthday">{fmtDate(m.birthday, "d MMMM")}</Fact>}
      {item.type === "contact" && (
        <Fact name="Last spoke">
          {m.lastContact ? smartDate(m.lastContact) : "Not logged"}
          <button className="font-medium text-primary hover:underline" onClick={() => patch({ metadata: { ...m, lastContact: new Date().toISOString() } })}>Spoke today</button>
        </Fact>
      )}
      {url && <Fact name="Link"><a href={url} target="_blank" rel="noopener noreferrer" className="truncate text-primary underline underline-offset-4">{url.replace(/^https?:\/\/(www\.)?/, "")}</a></Fact>}
      {other.map(([k, v]) => <Fact key={k} name={LABELS[k] ?? k.replace(/_/g, " ")}><span className="first-letter:uppercase">{String(v)}</span></Fact>)}
      {item.tags?.length > 0 && <Fact name="Tags">{item.tags.map((t: any) => <span key={t.tag.id}>#{t.tag.name}</span>)}</Fact>}
    </dl>
  );
}

function Notes({ item }: { item: any }) {
  const update = useUpdateItem();
  const openJournalEditor = useLifeOS((s) => s.openJournalEditor);
  const [draft, setDraft] = useState<string | null>(null);
  const journal = item.type === "journal";
  const edit = () => (journal ? openJournalEditor(item.id) : setDraft(item.content ?? ""));
  const save = () => attempt(async () => {
    await update.mutateAsync({ id: item.id, content: draft });
    setDraft(null);
  });
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-base font-semibold">{journal ? "Entry" : "Notes"}</h3>
        {draft === null && item.content && <button onClick={edit} className="text-sm font-medium text-primary hover:underline">Edit</button>}
      </div>
      {draft !== null ? (
        <>
          <Textarea autoFocus rows={7} aria-label="Notes" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") save(); }} placeholder="You can use Markdown" />
          <div className="mt-2 flex gap-2"><Button size="sm" disabled={update.isPending} onClick={save}>{update.isPending ? "Saving…" : "Save notes"}</Button><Button size="sm" variant="ghost" onClick={() => setDraft(null)}>Cancel</Button></div>
        </>
      ) : item.content ? (
        <div className="prose text-sm"><ReactMarkdown>{item.content}</ReactMarkdown></div>
      ) : (
        <button onClick={edit} className="text-sm text-muted-foreground hover:text-foreground">Add notes…</button>
      )}
    </section>
  );
}

function Links({ item }: { item: any }) {
  const [query, setQuery] = useState("");
  const { data } = useItems(query.trim() ? { q: query.trim(), limit: "12" } : { limit: "1" });
  const createLink = useCreateLink();
  const deleteLink = useDeleteLink();
  const openItemDetail = useLifeOS((s) => s.openItemDetail);
  const links = [
    ...(item.linksFrom ?? []).map((l: any) => ({ id: l.id, other: l.to, fromId: item.id, toId: l.to.id })),
    ...(item.linksTo ?? []).map((l: any) => ({ id: l.id, other: l.from, fromId: l.from.id, toId: item.id })),
  ];
  const linked = new Set([item.id, ...links.map((l) => l.other.id)]);
  const results = query.trim() ? (data?.items ?? []).filter((i: any) => !linked.has(i.id)).slice(0, 6) : [];
  return (
    <section>
      <h3 className="mb-2 text-base font-semibold">Linked to</h3>
      {links.length > 0 && (
        <ul className="mb-3 divide-y divide-border">
          {links.map((l) => (
            <li key={l.id} className="flex items-center gap-2">
              <button onClick={() => openItemDetail(l.other.id)} className="flex min-w-0 flex-1 items-center gap-2.5 py-2 text-left text-sm hover:underline">
                <Icon name={typeOf(l.other.type).icon} className="shrink-0" style={{ color: typeOf(l.other.type).color }} />
                <span className="truncate">{l.other.title}</span>
              </button>
              <button aria-label={`Unlink ${l.other.title}`} onClick={() => attempt(() => deleteLink.mutateAsync({ fromId: l.fromId, toId: l.toId }))} className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"><Icon name="X" /></button>
            </li>
          ))}
        </ul>
      )}
      <label className="flex h-9 items-center gap-2 rounded-md border border-input px-3 focus-within:border-ring">
        <Icon name="Link2" className="text-muted-foreground" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search for something to link" className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm" />
      </label>
      {results.length > 0 && (
        <ul className="mt-1 rounded-md border border-border p-1">
          {results.map((r: any) => (
            <li key={r.id}>
              <button
                onClick={() => attempt(async () => {
                  await createLink.mutateAsync({ fromId: item.id, toId: r.id, type: "related" });
                  setQuery("");
                })}
                className="flex w-full items-center gap-2.5 rounded px-2 py-1.5 text-left text-sm hover:bg-accent"
              >
                <Icon name={typeOf(r.type).icon} className="shrink-0" style={{ color: typeOf(r.type).color }} />
                <span className="truncate">{r.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {query.trim() && data && !results.length && <p className="mt-2 text-sm text-muted-foreground">Nothing else matches “{query.trim()}”.</p>}
    </section>
  );
}

function Pages({ item }: { item: any }) {
  const update = useUpdateItem();
  const total = Number(item.metadata.totalPages);
  const page = Number(item.metadata.currentPage) || 0;
  const [value, setValue] = useState(String(page));
  const save = (n: number) => {
    const next = Math.min(total, Math.max(0, Math.round(n) || 0));
    if (next === page) return;
    const finished = next === total;
    attempt(async () => {
      await update.mutateAsync({ id: item.id, metadata: { ...item.metadata, currentPage: next, status: finished ? "finished" : "reading" }, status: finished ? "done" : "active" });
      if (finished) notify.success("Finished", item.title);
    });
  };
  return (
    <section>
      <form className="flex items-center gap-2 text-sm" onSubmit={(e) => { e.preventDefault(); save(Number(value)); }}>
        <label htmlFor="page">On page</label>
        <input id="page" type="number" min={0} max={total} value={value} onChange={(e) => setValue(e.target.value)} onBlur={() => save(Number(value))} className="h-8 w-20 rounded-md border border-input bg-background px-2 text-sm tabular-nums" />
        <span className="text-muted-foreground">of {total}</span>
        {page < total && <Button type="button" size="sm" variant="outline" className="ml-auto" onClick={() => save(total)}>Finished it</Button>}
      </form>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (page / total) * 100)}%` }} /></div>
    </section>
  );
}

function Habit({ item }: { item: any }) {
  const tick = useTick();
  const today = dayKey();
  const m = item.metadata ?? {};
  const days = new Set<string>((item.habitLogs ?? []).map((l: any) => habitDay(l.date)));
  const done = days.has(today);
  const streak = currentStreak(days, today, m.cadence);
  const unit = m.cadence === "weekly" ? "week" : "day";
  return (
    <section>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-display text-xl font-semibold">{streak} {unit}{streak === 1 ? "" : "s"} in a row</p>
          {m.target && m.unit && <p className="text-sm text-muted-foreground">{m.target} {m.unit} each time</p>}
        </div>
        <Button size="sm" variant={done ? "outline" : "default"} onClick={() => tick(item.id, today, !done)}>{done && <Icon name="Check" />}{done ? "Done today" : "Mark today done"}</Button>
      </div>
      <YearGrid done={days} today={today} color={DOMAIN_MAP[item.domain?.key]?.color ?? "var(--primary)"} />
    </section>
  );
}
