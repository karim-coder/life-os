"use client";

import { useState } from "react";
import { useDomains, useItems } from "@/lib/hooks";
import { DOMAIN_MAP, ITEM_TYPE_MAP } from "@/lib/constants";
import { useLifeOS } from "@/store/life-os";
import { Button } from "@/components/ui/button";
import { EmptyState, FilterChip, PageHeader } from "../layout";
import { ItemCard } from "../item-card";
import { QuickLine } from "../quick-line";
import { FollowUps, Health, Money, Reading } from "../panels";
import { Icon } from "../icon";

/** The kinds of item each domain is mostly made of; the first is the default. */
const TYPES: Record<string, string[]> = {
  time_action: ["task", "routine", "goal"],
  network: ["contact", "event", "note"],
  admin: ["task", "document", "note"],
  growth: ["bookmark", "note", "goal"],
  wealth: ["finance", "task", "goal"],
  creativity: ["idea", "bookmark", "milestone"],
  health: ["symptom", "medication", "event"],
  mind_soul: ["journal", "affirmation", "vision"],
};

export function DomainView({ domainKey }: { domainKey: string }) {
  const openItemEditor = useLifeOS((s) => s.openItemEditor);
  const setView = useLifeOS((s) => s.setView);
  const { data: domData } = useDomains();
  const meta = DOMAIN_MAP[domainKey];
  const id = domData?.domains?.find((d: any) => d.key === domainKey)?.id;
  const [type, setType] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const { data, isLoading } = useItems({ domain: domainKey, status: "active,done" });

  const all = data?.items ?? [];
  const done = all.filter((i: any) => i.status === "done").length;
  const items = all.filter((i: any) => showDone || i.status !== "done");
  const byType = new Map<string, any[]>();
  for (const it of items) byType.set(it.type, [...(byType.get(it.type) ?? []), it]);
  const groups = [...byType].sort((a, b) => b[1].length - a[1].length).filter(([t]) => !type || t === type);

  return (
    <div className="space-y-6" aria-busy={isLoading}>
      <PageHeader
        title={meta.name}
        subtitle={meta.description}
        icon={meta.icon}
        color={meta.color}
        actions={
          <>
            {domainKey === "mind_soul" && <Button size="sm" variant="outline" onClick={() => setView("sanctuary")}><Icon name="Leaf" /> Open Sanctuary</Button>}
            {TYPES[domainKey].map((t) => (
              <Button key={t} variant="outline" size="sm" onClick={() => openItemEditor({ type: t, domainId: id })}>
                <Icon name="Plus" /> {ITEM_TYPE_MAP[t].name}
              </Button>
            ))}
          </>
        }
      />
      <QuickLine defaults={{ domainId: id }} placeholder={`Add a task to ${meta.name}`} />

      {domainKey === "network" && <FollowUps />}
      {domainKey === "growth" && <Reading full />}
      {domainKey === "health" && <Health />}
      {domainKey === "wealth" && <Money />}

      {isLoading ? (
        <div className="grid gap-2 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-20 rounded-lg" />)}</div>
      ) : !all.length ? (
        <EmptyState icon={meta.icon} title={`Nothing in ${meta.name} yet`} description="Add a task above, or start with one of the buttons at the top." />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            <FilterChip on={!type} onClick={() => setType(null)}>All {items.length}</FilterChip>
            {[...byType].map(([t, list]) => <FilterChip key={t} on={type === t} onClick={() => setType(type === t ? null : t)}>{ITEM_TYPE_MAP[t]?.name ?? t} {list.length}</FilterChip>)}
            {done > 0 && (
              <label className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
                <input type="checkbox" className="size-4 accent-primary" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Show {done} done
              </label>
            )}
          </div>
          {groups.map(([t, list]) => (
            <section key={t}>
              <h2 className="mb-2 text-base font-semibold">{ITEM_TYPE_MAP[t]?.plural ?? t}</h2>
              <div className="grid items-start gap-2 sm:grid-cols-2">{list.map((item) => <ItemCard key={item.id} item={item} showProject />)}</div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
