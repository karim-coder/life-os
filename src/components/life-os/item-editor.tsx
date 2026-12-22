"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLifeOS } from "@/store/life-os";
import { useCreateItem, useUpdateItem, useProjects, useDomains, useTags } from "@/lib/hooks";
import { ITEM_TYPES, DOMAINS, PRIORITY_META, ITEM_TYPE_MAP } from "@/lib/constants";
import { Icon } from "./icon";
import { notify } from "@/lib/toast";
import { toDateInput, fromDateInput } from "@/lib/dates";

const NUMERIC = ["amount", "current", "target", "currentPage", "totalPages", "rating", "severity"];

export function ItemEditor() {
  const { itemEditorOpen, itemEditorSeed, closeItemEditor } = useLifeOS();
  const create = useCreateItem();
  const update = useUpdateItem();
  const { data: projData } = useProjects();
  const { data: domData } = useDomains();
  const { data: tagData } = useTags();

  const projects = projData?.projects || [];
  const domains = domData?.domains || [];
  const tags = tagData?.tags || [];

  const [form, setForm] = useState<any>({});
  const [tagInput, setTagInput] = useState("");
  const [lastKey, setLastKey] = useState("");
  const key = itemEditorOpen ? `open:${itemEditorSeed?.id || "new"}` : "closed";
  if (key !== lastKey) {
    setLastKey(key);
    if (itemEditorOpen) {
      const seed = itemEditorSeed ?? {};
      setForm({
        type: "task",
        title: "",
        status: "active",
        priority: 0,
        dueDate: "",
        scheduledAt: "",
        ...seed,
        content: seed.content ?? "",
        domainId: seed.domainId ?? "",
        projectId: seed.projectId ?? "",
        metadata: seed.metadata ?? {},
        tagNames: seed.tagNames ?? seed.tags?.map((t: any) => t.tag.name) ?? [],
      });
      setTagInput("");
    }
  }

  function set(k: string, v: any) {
    setForm((f: any) => ({ ...f, [k]: v }));
  }
  function setMeta(k: string, v: any) {
    setForm((f: any) => ({ ...f, metadata: { ...f.metadata, [k]: v } }));
  }
  function addTag() {
    const t = tagInput.trim().toLowerCase();
    if (t && !form.tagNames.includes(t)) {
      set("tagNames", [...form.tagNames, t]);
    }
    setTagInput("");
  }

  async function save() {
    if (!form.title?.trim()) {
      notify.error("Title is required");
      return;
    }
    const meta = { ...form.metadata };
    for (const k of NUMERIC) if (meta[k] === "" || meta[k] == null) delete meta[k]; else meta[k] = Number(meta[k]);
    if (form.type === "finance") meta.kind ??= "expense";
    if (form.type === "bookmark") meta.medium ??= "book";
    if (form.type === "habit") meta.cadence ??= "daily";
    // A tag still being typed counts too.
    const pending = tagInput.trim().toLowerCase();
    const payload: any = {
      type: form.type,
      title: form.title.trim(),
      content: form.content || null,
      status: form.status,
      priority: Number(form.priority) || 0,
      domainId: form.domainId || null,
      projectId: form.projectId || null,
      dueDate: fromDateInput(form.dueDate) ?? null,
      scheduledAt: fromDateInput(form.scheduledAt) ?? null,
      metadata: meta,
      tagNames: [...new Set([...form.tagNames, ...(pending ? [pending] : [])])],
    };

    try {
      if (form.id) {
        await update.mutateAsync({ id: form.id, ...payload });
        notify.success("Updated");
      } else {
        await create.mutateAsync(payload);
        notify.success("Created");
      }
      closeItemEditor();
    } catch (e: any) {
      notify.error(e.message || "Failed to save");
    }
  }

  const typeMeta = ITEM_TYPE_MAP[form.type] || ITEM_TYPES[0];
  const isFinance = form.type === "finance";
  const isHabit = form.type === "habit";
  const isBookmark = form.type === "bookmark";
  const isContact = form.type === "contact";
  const isSymptom = form.type === "symptom";
  const isMedication = form.type === "medication";

  // type-specific hint text
  const typeHints: Record<string, string> = {
    task: "What needs to be done?",
    note: "Capture a thought or reference",
    journal: "What's on your mind right now?",
    habit: "What do you want to do regularly?",
    event: "What's happening and when?",
    finance: "Track income, expense, or a savings goal",
    contact: "Someone in your life",
    idea: "A spark worth keeping",
    goal: "An outcome you're working toward",
    bookmark: "A book, article, or media to revisit",
    symptom: "Log how you're feeling physically",
    medication: "A supplement or prescription",
    affirmation: "A phrase to repeat to yourself",
    vision: "A picture of your future",
    milestone: "A significant checkpoint",
    routine: "A repeatable sequence",
    document: "An important file or record",
  };

  return (
    <Dialog open={itemEditorOpen} onOpenChange={(o) => !o && closeItemEditor()}>
      <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[580px]">
        <DialogHeader className="shrink-0 space-y-0 border-b border-border px-6 py-4 text-left">
          <DialogTitle className="font-display text-lg">{form.id ? "Edit" : "New"} {typeMeta.name.toLowerCase()}</DialogTitle>
          <DialogDescription>{typeHints[form.type]}</DialogDescription>
        </DialogHeader>

        {/* ── Scrollable body ── */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          <div className="space-y-5">
            <div className="flex gap-2">
              <Select value={form.type} onValueChange={(v) => set("type", v)}>
                <SelectTrigger className="h-10 w-36 shrink-0" aria-label="Type"><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {ITEM_TYPES.map((t) => (
                    <SelectItem key={t.type} value={t.type}>
                      <span className="inline-flex items-center gap-2"><Icon name={t.icon} style={{ color: t.color }} />{t.name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                autoFocus
                value={form.title ?? ""}
                onChange={(e) => set("title", e.target.value)}
                aria-label="Title"
                placeholder="Title"
                className="h-10 text-base"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) save();
                }}
              />
            </div>

            {/* Section: Organization */}
            <div>
              <SectionLabel icon="FolderTree">Belongs to</SectionLabel>
              <div className="grid grid-cols-2 gap-2">
                <Select value={form.domainId || "none"} onValueChange={(v) => set("domainId", v === "none" ? "" : v)}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="No domain" /></SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectItem value="none">No domain</SelectItem>
                    {DOMAINS.filter((d) => domains.some((x: any) => x.key === d.key)).map((d) => (
                      <SelectItem key={d.key} value={domains.find((x: any) => x.key === d.key).id}>
                        <span className="inline-flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full" style={{ background: d.color }} />
                          {d.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={form.projectId || "none"} onValueChange={(v) => set("projectId", v === "none" ? "" : v)}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="No project" /></SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectItem value="none">No project</SelectItem>
                    {projects.map((p: any) => (
                      <SelectItem key={p.id} value={p.id}>
                        <span className="inline-flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                          {p.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Section: Status and priority */}
            <div>
              <SectionLabel icon="SlidersHorizontal">Status and priority</SectionLabel>
              <div className="grid grid-cols-2 gap-2">
                <Select value={form.status} onValueChange={(v) => set("status", v)}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="inbox">Inbox</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                    {form.status === "snoozed" && <SelectItem value="snoozed">Snoozed</SelectItem>}
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={String(form.priority)} onValueChange={(v) => set("priority", v)}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PRIORITY_META.map((p) => (
                      <SelectItem key={p.value} value={String(p.value)}>
                        <span className="inline-flex items-center gap-1.5">
                          {p.value > 0 && <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />}
                          {p.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Section: Timing */}
            {(typeMeta.hasDate || form.type === "task" || form.type === "finance" || form.type === "event" || form.type === "journal") && (
              <div>
                <SectionLabel icon="CalendarClock">Timing</SectionLabel>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Input type="datetime-local" value={toDateInput(form.dueDate)} onChange={(e) => set("dueDate", e.target.value)} className="h-9" />
                    <p className="mt-1 text-xs text-muted-foreground">Due</p>
                  </div>
                  <div>
                    <Input type="datetime-local" value={toDateInput(form.scheduledAt)} onChange={(e) => set("scheduledAt", e.target.value)} className="h-9" />
                    <p className="mt-1 text-xs text-muted-foreground">Scheduled for, or happened at</p>
                  </div>
                </div>
              </div>
            )}

            {(form.type === "task" || form.type === "milestone") && (
              <div>
                <SectionLabel icon="Repeat">Repeat</SectionLabel>
                <Select value={form.metadata?.recurring || "one-time"} onValueChange={(v) => setMeta("recurring", v === "one-time" ? undefined : v)}>
                  <SelectTrigger className="h-9 w-full" aria-label="Repeat"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="one-time">Does not repeat</SelectItem>
                    <SelectItem value="daily">Every day</SelectItem>
                    <SelectItem value="weekdays">Every weekday</SelectItem>
                    <SelectItem value="weekly">Every week</SelectItem>
                    <SelectItem value="monthly">Every month</SelectItem>
                    <SelectItem value="yearly">Every year</SelectItem>
                  </SelectContent>
                </Select>
                {form.metadata?.recurring && !form.dueDate && <p className="mt-1 text-sm text-destructive">Set a due date so it knows when to repeat.</p>}
              </div>
            )}

            {/* Type-specific metadata */}
            {isFinance && (
              <MetadataSection icon="Wallet" label="Finance details" color={typeMeta.color}>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <FieldLabel>Kind</FieldLabel>
                    <Select value={form.metadata?.kind || "expense"} onValueChange={(v) => setMeta("kind", v)}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="expense">Expense</SelectItem>
                        <SelectItem value="income">Income</SelectItem>
                        <SelectItem value="goal">Savings goal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <FieldLabel>{form.metadata?.kind === "goal" ? "Target ($)" : "Amount ($)"}</FieldLabel>
                    <Input type="number" step="0.01" value={form.metadata?.amount || ""} onChange={(e) => setMeta("amount", e.target.value)} className="h-9" placeholder="0.00" />
                  </div>
                  {form.metadata?.kind === "goal" ? (
                    <div className="col-span-2">
                      <FieldLabel>Saved so far ($)</FieldLabel>
                      <Input type="number" step="0.01" min="0" value={form.metadata?.current ?? ""} onChange={(e) => setMeta("current", e.target.value)} className="h-9" placeholder="0.00" />
                    </div>
                  ) : (
                    <div className="col-span-2">
                      <FieldLabel>Recurrence</FieldLabel>
                      <Select value={form.metadata?.recurring || "one-time"} onValueChange={(v) => setMeta("recurring", v)}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="one-time">One-time</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="yearly">Yearly</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </MetadataSection>
            )}

            {isHabit && (
              <MetadataSection icon="Repeat" label="Habit setup" color={typeMeta.color}>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-1">
                    <FieldLabel>Cadence</FieldLabel>
                    <Select value={form.metadata?.cadence || "daily"} onValueChange={(v) => setMeta("cadence", v)}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="weekdays">Weekdays</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <FieldLabel>Target</FieldLabel>
                    <Input type="number" value={form.metadata?.target || ""} onChange={(e) => setMeta("target", e.target.value)} className="h-9" placeholder="1" />
                  </div>
                  <div>
                    <FieldLabel>Unit</FieldLabel>
                    <Input value={form.metadata?.unit || ""} onChange={(e) => setMeta("unit", e.target.value)} className="h-9" placeholder="min" />
                  </div>
                </div>
              </MetadataSection>
            )}

            {isBookmark && (
              <MetadataSection icon="Bookmark" label={form.metadata?.medium === "book" ? "Book details" : form.metadata?.medium === "movie" || form.metadata?.medium === "video" ? "Watch list" : "Media details"} color={typeMeta.color}>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <FieldLabel>Medium</FieldLabel>
                    <Select value={form.metadata?.medium || "book"} onValueChange={(v) => setMeta("medium", v)}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="book">Book</SelectItem>
                        <SelectItem value="article">Article</SelectItem>
                        <SelectItem value="course">Course</SelectItem>
                        <SelectItem value="movie">Movie</SelectItem>
                        <SelectItem value="video">Video</SelectItem>
                        <SelectItem value="podcast">Podcast</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <FieldLabel>Author / Creator</FieldLabel>
                    <Input value={form.metadata?.author || ""} onChange={(e) => setMeta("author", e.target.value)} className="h-9" placeholder="Name…" />
                  </div>
                  <div className="col-span-2">
                    <FieldLabel>URL</FieldLabel>
                    <Input value={form.metadata?.url || ""} onChange={(e) => setMeta("url", e.target.value)} className="h-9" placeholder="https://…" />
                  </div>

                  {/* Reading progress for books */}
                  {form.metadata?.medium === "book" && (
                    <>
                      <div>
                        <FieldLabel>Current page</FieldLabel>
                        <Input
                          type="number"
                          min={0}
                          value={form.metadata?.currentPage || ""}
                          onChange={(e) => setMeta("currentPage", Number(e.target.value) || 0)}
                          className="h-9"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <FieldLabel>Total pages</FieldLabel>
                        <Input
                          type="number"
                          min={1}
                          value={form.metadata?.totalPages || ""}
                          onChange={(e) => setMeta("totalPages", Number(e.target.value) || 0)}
                          className="h-9"
                          placeholder="e.g. 320"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <FieldLabel>Status</FieldLabel>
                    <Select value={form.metadata?.status || "queued"} onValueChange={(v) => setMeta("status", v)}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="queued">{form.metadata?.medium === "movie" || form.metadata?.medium === "video" ? "Want to watch" : "Queued"}</SelectItem>
                        <SelectItem value="reading">{form.metadata?.medium === "book" ? "Reading" : form.metadata?.medium === "movie" || form.metadata?.medium === "video" ? "Watching" : "In progress"}</SelectItem>
                        <SelectItem value="finished">{form.metadata?.medium === "movie" || form.metadata?.medium === "video" ? "Watched" : "Finished"}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <FieldLabel>Rating</FieldLabel>
                    <Select value={String(form.metadata?.rating || 0)} onValueChange={(v) => setMeta("rating", Number(v))}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[0, 1, 2, 3, 4, 5].map((r) => (
                          <SelectItem key={r} value={String(r)}>{r === 0 ? "Not rated" : `${r} ★`}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </MetadataSection>
            )}

            {isContact && (
              <MetadataSection icon="User" label="Contact details" color={typeMeta.color}>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <FieldLabel>Relationship</FieldLabel>
                    <Input value={form.metadata?.relationship || ""} onChange={(e) => setMeta("relationship", e.target.value)} className="h-9" placeholder="friend, mentor…" />
                  </div>
                  <div>
                    <FieldLabel>Birthday</FieldLabel>
                    <Input type="date" value={form.metadata?.birthday ? form.metadata?.birthday.slice(0, 10) : ""} onChange={(e) => setMeta("birthday", e.target.value)} className="h-9" />
                  </div>
                </div>
              </MetadataSection>
            )}

            {isSymptom && (
              <MetadataSection icon="Thermometer" label="Symptom details" color={typeMeta.color}>
                <div>
                  <FieldLabel>Severity (1-5)</FieldLabel>
                  <Input type="number" min={1} max={5} value={form.metadata?.severity || ""} onChange={(e) => setMeta("severity", e.target.value)} className="h-9" />
                </div>
              </MetadataSection>
            )}

            {isMedication && (
              <MetadataSection icon="Pill" label="Medication details" color={typeMeta.color}>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <FieldLabel>Dose</FieldLabel>
                    <Input value={form.metadata?.dose || ""} onChange={(e) => setMeta("dose", e.target.value)} className="h-9" placeholder="100mg" />
                  </div>
                  <div>
                    <FieldLabel>Frequency</FieldLabel>
                    <Input value={form.metadata?.frequency || ""} onChange={(e) => setMeta("frequency", e.target.value)} className="h-9" placeholder="daily" />
                  </div>
                </div>
              </MetadataSection>
            )}

            {/* Section: Notes */}
            <div>
              <SectionLabel icon="FileText">Notes</SectionLabel>
              <Textarea
                rows={4}
                value={form.content || ""}
                onChange={(e) => set("content", e.target.value)}
                placeholder="Add details… (Markdown supported)"
                className="resize-none"
              />
            </div>

            {/* Section: Tags */}
            <div>
              <SectionLabel icon="Tags">Tags</SectionLabel>
              <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-background p-2">
                {form.tagNames?.map((t: string) => (
                  <span key={t} className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium">
                    #{t}
                    <button onClick={() => set("tagNames", form.tagNames.filter((x: string) => x !== t))} className="text-muted-foreground transition-colors hover:text-destructive">
                      <Icon name="X" className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                  list="tag-suggestions"
                  placeholder="add tag…"
                  className="min-w-[80px] flex-1 bg-transparent text-xs outline-none"
                />
                <datalist id="tag-suggestions">
                  {tags.map((t: any) => (
                    <option key={t.id} value={t.name} />
                  ))}
                </datalist>
              </div>
            </div>
          </div>
        </div>

        {/* ── Sticky footer ── */}
        <div className="flex flex-shrink-0 items-center justify-end gap-2 border-t border-border bg-background px-6 py-3">
          <Button variant="ghost" onClick={closeItemEditor} className="h-9">Cancel</Button>
          <Button
            onClick={save}
            disabled={create.isPending || update.isPending}
            className="h-9 gap-1.5"
          >
            <Icon name={form.id ? "Save" : "Plus"} className="h-3.5 w-3.5" />
            {form.id ? "Save changes" : "Create"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Helper components ──
function SectionLabel({ children, icon }: { children: React.ReactNode; icon: string }) {
  return (
    <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
      <Icon name={icon} className="h-3 w-3" />
      {children}
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <p className="mb-1 text-xs font-medium text-muted-foreground">{children}</p>;
}

function MetadataSection({ icon, label, color, children }: { icon: string; label: string; color: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-muted p-4">
      <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold" style={{ color }}>
        <Icon name={icon} className="h-3 w-3" />
        {label}
      </div>
      {children}
    </div>
  );
}
