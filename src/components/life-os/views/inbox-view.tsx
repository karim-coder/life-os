"use client";

import { useEffect, useState } from "react";
import { useLifeOS } from "@/store/life-os";
import { api, useDeleteItem, useDomains, useInbox, useProjects, useUpdateItem } from "@/lib/hooks";
import { DOMAIN_MAP, ITEM_TYPES, ITEM_TYPE_MAP } from "@/lib/constants";
import { onDay } from "@/lib/dates";
import { notify, toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "../icon";
import { EmptyState, PageHeader } from "../layout";
import { ItemCard } from "../item-card";
import { QuickLine } from "../quick-line";
import { WhenMenu } from "../when-menu";

const plural = (n: number) => `${n} item${n === 1 ? "" : "s"}`;
const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

export function InboxView() {
  const { data, isLoading } = useInbox();
  const openItemEditor = useLifeOS((s) => s.openItemEditor);
  const update = useUpdateItem();
  const del = useDeleteItem();
  const { data: domData } = useDomains();
  const { data: projData } = useProjects();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [suggestions, setSuggestions] = useState<Record<string, any>>({});
  const [thinking, setThinking] = useState(false);
  const [aiOn, setAiOn] = useState(false);

  const items = data?.items ?? [];
  const chosen = items.filter((i) => selected.has(i.id));
  const domains = domData?.domains ?? [];
  const projects = projData?.projects ?? [];

  useEffect(() => {
    api("/api/preferences").then((p) => setAiOn(p.aiEnabled && p.aiSmartInbox)).catch(() => {});
  }, []);

  /** Moves items out of the inbox, with a way back. */
  async function sort(list: any[], change: Record<string, unknown>, done: string) {
    try {
      await Promise.all(list.map((i) => update.mutateAsync({ id: i.id, ...change })));
      setSelected(new Set());
      toast.success(done, {
        action: {
          label: "Undo",
          onClick: () =>
            Promise.all(list.map((i) => update.mutateAsync({
              id: i.id, status: "inbox", type: i.type, domainId: i.domainId, projectId: i.projectId, metadata: i.metadata ?? {},
            }))).catch((e) => notify.error(message(e))),
        },
      });
    } catch (e) {
      notify.error(message(e));
    }
  }

  const snooze = (item: any, day: Date) =>
    sort([item], { status: "snoozed", metadata: { ...item.metadata, snoozedUntil: onDay(day) } }, `Back in your inbox ${day.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}`);

  async function suggest() {
    setThinking(true);
    try {
      const { suggestions: list = [] } = await api("/api/ai/smart-inbox", "POST");
      setSuggestions(Object.fromEntries(list.map((s: any) => [s.itemId, s])));
      if (!list.length) notify.info("No suggestions this time");
    } catch (e) {
      notify.error(message(e));
    } finally {
      setThinking(false);
    }
  }

  const picker = (label: string, options: [string, string][], field: string) => (
    <select
      value=""
      aria-label={`Set ${label}`}
      onChange={(e) => {
        const value = e.target.value;
        Promise.all(chosen.map((i) => update.mutateAsync({ id: i.id, [field]: value })))
          .then(() => notify.success(`${plural(chosen.length)} updated`), (err) => notify.error(message(err)));
      }}
      className="h-8 rounded-md border border-input bg-background px-2 text-sm"
    >
      <option value="" disabled>{label}</option>
      {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
    </select>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inbox"
        subtitle="Decide what each thing is, or snooze it until it matters."
        actions={items.length > 0 && aiOn && (
          <Button variant="outline" size="sm" onClick={suggest} disabled={thinking}>
            <Icon name={thinking ? "Loader2" : "Bot"} className={thinking ? "animate-spin" : ""} /> {thinking ? "Reading your inbox…" : "Suggest with AI"}
          </Button>
        )}
      />
      <QuickLine defaults={{ status: "inbox", type: "note" }} placeholder="Drop a thought here" />

      {items.length > 0 && (
        <div className="flex min-h-10 flex-wrap items-center gap-2 border-b border-border pb-3 text-sm">
          <label className="flex items-center gap-2.5">
            <input
              type="checkbox"
              className="size-[18px] accent-primary"
              checked={chosen.length === items.length}
              ref={(el) => { if (el) el.indeterminate = chosen.length > 0 && chosen.length < items.length; }}
              onChange={(e) => setSelected(new Set(e.target.checked ? items.map((i) => i.id) : []))}
            />
            {chosen.length ? `${chosen.length} selected` : plural(items.length)}
          </label>
          {chosen.length > 0 && (
            <div className="ml-auto flex flex-wrap items-center gap-2">
              {picker("Type", ITEM_TYPES.map((t) => [t.type, t.name]), "type")}
              {picker("Domain", domains.map((d: any) => [d.id, DOMAIN_MAP[d.key]?.name ?? d.name]), "domainId")}
              {projects.length > 0 && picker("Project", projects.map((p: any) => [p.id, p.name]), "projectId")}
              <Button size="sm" onClick={() => sort(chosen, { status: "active" }, `${plural(chosen.length)} sorted`)}>Move out of inbox</Button>
            </div>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-16 rounded-lg" />)}</div>
      ) : !items.length ? (
        <EmptyState icon="Inbox" title="Inbox empty" description="Press ⌘K or Ctrl K anywhere to add something, then sort it here when you have a minute." />
      ) : (
        <ul className="space-y-2">
          {items.map((item) => {
            const s = suggestions[item.id];
            return (
              <li key={item.id}>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    aria-label={`Select ${item.title}`}
                    className="size-[18px] shrink-0 accent-primary"
                    checked={selected.has(item.id)}
                    onChange={(e) => setSelected((old) => { const n = new Set(old); if (e.target.checked) n.add(item.id); else n.delete(item.id); return n; })}
                  />
                  <ItemCard item={item} showProject className="min-w-0 flex-1" />
                  <div className="flex shrink-0 flex-col sm:flex-row">
                    <IconButton label={`Keep ${item.title}`} icon="Check" onClick={() => sort([item], { status: "active" }, `${ITEM_TYPE_MAP[item.type]?.name ?? "Item"} kept`)} />
                    <WhenMenu includeToday={false} onPick={(day) => day && snooze(item, day)}>
                      <button aria-label={`Snooze ${item.title}`} title="Snooze" className={ICON_BUTTON}><Icon name="AlarmClock" /></button>
                    </WhenMenu>
                    <IconButton label={`Edit ${item.title}`} icon="Pencil" onClick={() => openItemEditor(item)} />
                    <IconButton label={`Delete ${item.title}`} icon="Trash2" onClick={() => del.mutate(item.id, { onSuccess: () => notify.success("Deleted", item.title), onError: (e) => notify.error(e.message) })} />
                  </div>
                </div>
                {s && (
                  <div className="ml-[30px] mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-accent px-3 py-2 text-sm">
                    <span className="font-medium">{ITEM_TYPE_MAP[s.suggestedType]?.name}{DOMAIN_MAP[s.suggestedDomainKey] && ` in ${DOMAIN_MAP[s.suggestedDomainKey].name}`}</span>
                    <span className="min-w-0 flex-1 text-muted-foreground">{s.reason}</span>
                    <Button
                      size="sm"
                      onClick={() => {
                        setSuggestions(({ [item.id]: _, ...rest }) => rest);
                        sort([item], { type: s.suggestedType, domainId: s.suggestedDomainId ?? item.domainId, projectId: s.suggestedProjectId ?? item.projectId, status: "active" }, "Sorted");
                      }}
                    >
                      Use this
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const ICON_BUTTON = "flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground";
function IconButton({ label, icon, onClick }: { label: string; icon: string; onClick: () => void }) {
  return <button aria-label={label} title={label.split(" ")[0]} onClick={onClick} className={ICON_BUTTON}><Icon name={icon} /></button>;
}
