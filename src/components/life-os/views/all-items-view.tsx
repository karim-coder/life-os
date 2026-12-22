"use client";

import { useDeferredValue, useState } from "react";
import { useItems } from "@/lib/hooks";
import { DOMAINS, ITEM_TYPES } from "@/lib/constants";
import { useLifeOS } from "@/store/life-os";
import { Button } from "@/components/ui/button";
import { Icon } from "../icon";
import { EmptyState, PageHeader } from "../layout";
import { ItemCard } from "../item-card";

const LIMIT = 200;
const STATUSES = [["active,inbox", "Open"], ["done", "Done"], ["snoozed", "Snoozed"], ["archived", "Archived"], ["active,inbox,done,snoozed,archived", "Everything"]];
const SORTS = [["updatedAt:desc", "Recently changed"], ["createdAt:desc", "Newest"], ["createdAt:asc", "Oldest"], ["dueDate:asc", "Due date"], ["title:asc", "Title, A to Z"]];

export function AllItemsView() {
  const openItemEditor = useLifeOS((s) => s.openItemEditor);
  const [q, setQ] = useState("");
  const [f, setF] = useState({ status: STATUSES[0][0], type: "", domain: "", sort: SORTS[0][0] });
  const [orderBy, order] = f.sort.split(":");
  const search = useDeferredValue(q.trim());
  const { data, isLoading } = useItems({
    ...(search && { q: search }),
    ...(f.type && { type: f.type }),
    ...(f.domain && { domain: f.domain }),
    status: f.status, orderBy, order, limit: String(LIMIT),
  });
  const items = data?.items ?? [];
  const select = (key: keyof typeof f, label: string, options: string[][]) => (
    <select aria-label={label} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} className="h-9 min-w-0 rounded-md border border-input bg-background px-2 text-sm">
      {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
    </select>
  );

  return (
    <div className="space-y-5">
      <PageHeader title="All items" subtitle="Everything you have saved, in one list." actions={<Button onClick={() => openItemEditor()}><Icon name="Plus" /> New item</Button>} />
      <div className="flex flex-wrap gap-2">
        <label className="flex h-9 min-w-52 flex-1 items-center gap-2 rounded-md border border-input px-3 focus-within:border-ring">
          <Icon name="Search" className="text-muted-foreground" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search titles and text" className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm" />
        </label>
        {select("status", "Status", STATUSES)}
        {select("type", "Type", [["", "All types"], ...ITEM_TYPES.map((t) => [t.type, t.name])])}
        {select("domain", "Life domain", [["", "All domains"], ...DOMAINS.map((d) => [d.key, d.name])])}
        {select("sort", "Sort by", SORTS)}
      </div>
      {isLoading ? (
        <div className="grid gap-2 sm:grid-cols-2">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton h-20 rounded-lg" />)}</div>
      ) : !items.length ? (
        <EmptyState icon="Search" title="No matches" description={search ? `Nothing found for “${search}”. Try another word, or change the filters.` : "Nothing here with these filters."} />
      ) : (
        <>
          <p className="text-sm text-muted-foreground" aria-live="polite">{items.length === LIMIT ? `The first ${LIMIT} items. Search or filter to narrow it down.` : `${items.length} ${items.length === 1 ? "item" : "items"}`}</p>
          <div className="grid items-start gap-2 sm:grid-cols-2">{items.map((item) => <ItemCard key={item.id} item={item} showProject />)}</div>
        </>
      )}
    </div>
  );
}
