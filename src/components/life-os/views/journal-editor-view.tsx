"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useCreateItem, useDeleteItem, useDomains, useItem, useUpdateItem } from "@/lib/hooks";
import { fmtDate, fromDateInput, toDateInput } from "@/lib/dates";
import { notify, toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useLifeOS } from "@/store/life-os";
import { Button } from "@/components/ui/button";
import { Icon } from "../icon";
import { EmptyState } from "../layout";
import { MOODS } from "../mood-check-in";

const RichTextEditor = dynamic(() => import("../rich-text-editor").then((m) => m.RichTextEditor), {
  ssr: false,
  loading: () => <div className="skeleton h-72 rounded-lg" />,
});

const DRAFT = "lifeos-journal-draft";
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

interface Entry { title: string; content: string; scheduledAt: string; mood: number | null }

function readDraft(): Partial<Entry> {
  try {
    return JSON.parse(localStorage.getItem(DRAFT) ?? "{}");
  } catch {
    return {};
  }
}

export function JournalEditorView() {
  const id = useLifeOS((s) => s.journalEditId);
  const setView = useLifeOS((s) => s.setView);
  const { data: item, isLoading, error } = useItem(id);
  if (id && isLoading) return <div className="mx-auto max-w-3xl space-y-4" aria-busy="true"><div className="skeleton h-12 rounded-lg" /><div className="skeleton h-80 rounded-lg" /></div>;
  if (id && (error || !item)) return <EmptyState icon="BookHeart" title="This entry is gone" description="It may have been deleted on another device." action={{ label: "Back to Sanctuary", onClick: () => setView("sanctuary") }} />;
  // Mounted only once the entry has arrived, so saving can never blank it out.
  return <Editor key={id ?? "new"} item={id ? item : null} />;
}

function Editor({ item }: { item: any }) {
  const setView = useLifeOS((s) => s.setView);
  const openJournalEditor = useLifeOS((s) => s.openJournalEditor);
  const { data: domData } = useDomains();
  const create = useCreateItem();
  const update = useUpdateItem();
  const del = useDeleteItem();
  const [entry, setEntry] = useState<Entry>(() => ({
    title: item?.title ?? "",
    content: item?.content ?? "",
    scheduledAt: toDateInput(item?.scheduledAt ?? item?.createdAt ?? new Date().toISOString()),
    mood: item?.metadata?.mood ?? null,
    ...(item ? {} : readDraft()),
  }));
  const [state, setState] = useState<"saved" | "changed" | "saving">("saved");
  const latest = useRef(entry);

  function set(change: Partial<Entry>) {
    latest.current = { ...latest.current, ...change };
    setEntry(latest.current);
    setState("changed");
  }

  async function save() {
    const now = latest.current;
    if (!now.title.trim() && !now.content.trim()) return;
    setState("saving");
    const body = {
      title: now.title.trim() || fmtDate(fromDateInput(now.scheduledAt), "EEEE d MMMM"),
      content: now.content,
      scheduledAt: fromDateInput(now.scheduledAt) ?? null,
      metadata: { ...item?.metadata, mood: now.mood ?? undefined },
    };
    try {
      if (item) {
        await update.mutateAsync({ id: item.id, ...body });
      } else {
        const domainId = domData?.domains?.find((d: any) => d.key === "mind_soul")?.id ?? null;
        const made = await create.mutateAsync({ type: "journal", status: "active", domainId, ...body });
        localStorage.removeItem(DRAFT);
        notify.success("Entry saved");
        openJournalEditor(made.id);
      }
      setState(latest.current === now ? "saved" : "changed");
    } catch (e) {
      setState("changed");
      notify.error(message(e));
    }
  }

  // An entry that exists saves itself. A new one is kept as a draft in this browser.
  useEffect(() => {
    if (state !== "changed") return;
    const timer = setTimeout(() => {
      if (item) save();
      else localStorage.setItem(DRAFT, JSON.stringify(entry));
    }, item ? 1200 : 400);
    return () => clearTimeout(timer);
  }, [entry, state]);

  function remove() {
    toast("Delete this entry?", {
      description: "This cannot be undone.",
      action: {
        label: "Delete",
        onClick: async () => {
          try {
            if (item) await del.mutateAsync(item.id);
            else localStorage.removeItem(DRAFT);
            notify.success("Entry deleted");
            setView("sanctuary");
          } catch (e) {
            notify.error(message(e));
          }
        },
      },
      cancel: { label: "Keep", onClick: () => {} },
    });
  }

  const count = words(entry.content);
  return (
    <div
      className="mx-auto max-w-3xl"
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "s") {
          e.preventDefault();
          save();
        }
      }}
    >
      <div className="mb-8 flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" className="-ml-3" onClick={async () => { if (item && state === "changed") await save(); setView("sanctuary"); }}><Icon name="ArrowLeft" /> Sanctuary</Button>
        <span className="ml-auto text-sm text-muted-foreground" aria-live="polite">
          {item ? { saved: "Saved", changed: "Editing", saving: "Saving…" }[state] : entry.content || entry.title ? "Draft kept in this browser" : ""}
        </span>
        <Button variant="ghost" size="icon" className="size-8" aria-label="Delete entry" onClick={remove}><Icon name="Trash2" /></Button>
        {!item && <Button size="sm" disabled={create.isPending || !(entry.title.trim() || entry.content.trim())} onClick={save}>{create.isPending ? "Saving…" : "Save entry"}</Button>}
      </div>

      <input value={entry.title} onChange={(e) => set({ title: e.target.value })} placeholder="Title" aria-label="Title" className="w-full bg-transparent font-display text-3xl font-semibold outline-none placeholder:text-muted-foreground sm:text-4xl" />
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
        <input type="datetime-local" aria-label="When" value={entry.scheduledAt} onChange={(e) => e.target.value && set({ scheduledAt: e.target.value })} className="rounded bg-transparent" />
        <div className="flex gap-0.5" role="group" aria-label="Mood">
          {MOODS.map((m) => (
            <button key={m.value} aria-pressed={entry.mood === m.value} aria-label={m.label} title={m.label} onClick={() => set({ mood: entry.mood === m.value ? null : m.value })} className={cn("flex size-8 items-center justify-center rounded-md hover:bg-accent", entry.mood === m.value && "bg-primary text-primary-foreground hover:bg-primary")}>
              <Icon name={m.icon} className="h-5 w-5" />
            </button>
          ))}
        </div>
        {count > 0 && <span className="tabular-nums">{count} {count === 1 ? "word" : "words"}</span>}
      </div>
      <div className="mt-6"><RichTextEditor value={entry.content} onChange={(content) => set({ content })} placeholder="What happened? How did it feel?" /></div>
    </div>
  );
}
