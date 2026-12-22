"use client";

import { useInsights, useItems, useOnThisDay, useUpdateItem } from "@/lib/hooks";
import { ITEM_TYPE_MAP } from "@/lib/constants";
import { daysFromToday, fmtDate, smartDate } from "@/lib/dates";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useLifeOS } from "@/store/life-os";
import { Button } from "@/components/ui/button";
import { Icon } from "./icon";
import { SectionCard } from "./layout";
import { PanelBones } from "./skeletons";

const money = (n: number) => `${n < 0 ? "−" : ""}$${Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

function Rows({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="[&+&]:mt-4">
      {title && <h3 className="mb-0.5 text-sm text-muted-foreground">{title}</h3>}
      <ul className="divide-y divide-border">{children}</ul>
    </div>
  );
}

function Row({ item, note, end }: { item: any; note?: string; end?: React.ReactNode }) {
  const open = useLifeOS((s) => s.openItemDetail);
  return (
    <li className="flex items-center gap-3 py-2">
      <button onClick={() => open(item.id)} className="group min-w-0 flex-1 text-left">
        <span className="block truncate text-sm group-hover:underline">{item.title}</span>
        {note && <span className="block text-xs text-muted-foreground">{note}</span>}
      </button>
      {end}
    </li>
  );
}

function Bar({ value, color = "var(--primary)" }: { value: number; color?: string }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} />
    </div>
  );
}

/** Days between catch-ups, by how close someone is. */
const CADENCE: Record<string, number> = { "close friend": 14, family: 14, friend: 30, mentor: 45, colleague: 60, acquaintance: 90 };

export function FollowUps() {
  const { data, isLoading } = useItems({ type: "contact", status: "active,done" });
  const update = useUpdateItem();
  const due = (data?.items ?? [])
    .map((c: any) => {
      const days = c.metadata?.lastContact ? -daysFromToday(c.metadata.lastContact) : null;
      return { ...c, days, late: days === null ? 0 : days - (CADENCE[c.metadata?.relationship?.toLowerCase()] ?? 45) };
    })
    .filter((c: any) => c.late >= 0)
    .sort((a: any, b: any) => b.late - a.late)
    .slice(0, 4);
  if (isLoading) return <PanelBones rows={2} />;
  if (!due.length) return null;
  return (
    <SectionCard title="Time to catch up">
      <Rows>
        {due.map((c: any) => (
          <Row
            key={c.id}
            item={c}
            note={c.days === null ? "No contact logged yet" : `Last spoke ${c.days} days ago`}
            end={
              <Button
                size="sm"
                variant="outline"
                disabled={update.isPending}
                aria-label={`Spoke with ${c.title} today`}
                onClick={() =>
                  update.mutate(
                    { id: c.id, metadata: { ...c.metadata, lastContact: new Date().toISOString() } },
                    { onSuccess: () => notify.success("Logged", `You spoke with ${c.title} today`), onError: (e) => notify.error(e.message) },
                  )
                }
              >
                Spoke today
              </Button>
            }
          />
        ))}
      </Rows>
    </SectionCard>
  );
}

export function Reading({ full }: { full?: boolean }) {
  const { data, isLoading } = useItems({ type: "bookmark", status: "active,done" });
  const books = (data?.items ?? []).filter((b: any) => b.metadata?.medium === "book");
  const is = (status: string) => books.filter((b: any) => b.metadata?.status === status);
  const reading = is("reading");
  const queued = is("queued");
  const finished = books.filter((b: any) => b.metadata?.status === "finished" || b.status === "done");
  if (isLoading) return <PanelBones rows={full ? 4 : 1} />;
  if (full ? !books.length : !reading.length) return null;
  const row = (b: any) => <Row key={b.id} item={b} note={b.metadata.author} end={b.metadata.rating > 0 && <span className="flex items-center gap-1 text-sm tabular-nums"><Icon name="Star" className="h-3.5 w-3.5 fill-now-fill text-now-fill" />{b.metadata.rating}</span>} />;
  return (
    <SectionCard title="Reading">
      {reading.length > 0 && <Rows title={full ? "Now" : undefined}>{reading.map(row)}</Rows>}
      {full && queued.length > 0 && <Rows title="Up next">{queued.slice(0, 4).map(row)}</Rows>}
      {full && finished.length > 0 && <Rows title="Finished">{finished.slice(0, 4).map(row)}</Rows>}
    </SectionCard>
  );
}

export function OnThisDay() {
  const { data } = useOnThisDay();
  const setView = useLifeOS((s) => s.setView);
  const year = new Date().getFullYear();
  const ago = (d: string) => {
    const n = year - new Date(d).getFullYear();
    return n === 1 ? "A year ago" : `${n} years ago`;
  };
  if (!data || !(data.journals.length + data.reviews.length + data.completed.length)) return null;
  return (
    <SectionCard title="On this day">
      <Rows>
        {data.journals.map((j: any) => <Row key={j.id} item={j} note={ago(j.scheduledAt || j.createdAt)} />)}
        {data.reviews.map((r: any) => (
          <li key={r.id} className="py-2">
            <button onClick={() => setView("reviews")} className="block w-full text-left text-sm hover:underline">{r.wins || r.gratitude || `Your ${r.type} review`}</button>
            <span className="text-xs text-muted-foreground">{ago(r.date)}</span>
          </li>
        ))}
        {data.completed.map((c: any) => <Row key={c.id} item={c} note={`${ago(c.completedAt)}, you finished this ${ITEM_TYPE_MAP[c.type]?.name.toLowerCase() ?? "item"}`} />)}
      </Rows>
    </SectionCard>
  );
}

/** Income, costs and savings per month, whatever each item's own schedule is. */
export function Money() {
  const { data, isLoading } = useInsights();
  const { data: rows, isLoading: rowsLoading } = useItems({ type: "finance", status: "active" });
  const f = data?.finance;
  if (isLoading || rowsLoading) return <div className="grid items-start gap-6 lg:grid-cols-2"><PanelBones rows={4} /><PanelBones rows={4} /></div>;
  if (!f || !rows?.items.length) return null;
  const costs = rows.items
    .filter((i: any) => i.metadata?.kind === "expense" && ["weekly", "monthly", "yearly"].includes(i.metadata?.recurring))
    .sort((a: any, b: any) => +new Date(a.dueDate ?? 8.64e15) - +new Date(b.dueDate ?? 8.64e15));
  const goals = rows.items.filter((i: any) => i.metadata?.kind === "goal");
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2 lg:[&>*]:min-w-0">
      <SectionCard title="In a typical month">
        <MoneySummary finance={f} />
        {goals.length > 0 && <Rows title="Saving for">{goals.map((g: any) => <SavingsGoal key={g.id} item={g} />)}</Rows>}
      </SectionCard>
      {costs.length > 0 && (
        <SectionCard title="Regular payments">
          <Rows>
            {costs.map((c: any) => (
              <Row key={c.id} item={c} note={`${c.metadata.recurring[0].toUpperCase()}${c.metadata.recurring.slice(1)}${c.dueDate ? `, next ${smartDate(c.dueDate).replace(/^(To|In)/, (w) => w.toLowerCase())}` : ""}`} end={<span className="text-sm tabular-nums">${Number(c.metadata.amount || 0).toLocaleString()}</span>} />
            ))}
          </Rows>
        </SectionCard>
      )}
    </div>
  );
}

export function MoneySummary({ finance: f }: { finance: { income: number; expenses: number; net: number } }) {
  return (
    <dl className="mb-4 space-y-2 text-sm">
      {[["Coming in", f.income], ["Going out", f.expenses]].map(([name, value]) => (
        <div key={name}>
          <div className="mb-1 flex justify-between"><dt className="text-muted-foreground">{name}</dt><dd className="tabular-nums">{money(value as number)}</dd></div>
          <Bar value={((value as number) / Math.max(f.income, f.expenses, 1)) * 100} color={name === "Coming in" ? "#2ca962" : "#e56e73"} />
        </div>
      ))}
      <div className="flex items-baseline justify-between border-t border-border pt-2">
        <dt>{f.net >= 0 ? "Left over" : "Short by"}</dt>
        <dd className="font-display text-xl font-semibold tabular-nums">{money(Math.abs(f.net))}</dd>
      </div>
    </dl>
  );
}

function SavingsGoal({ item }: { item: any }) {
  const open = useLifeOS((s) => s.openItemDetail);
  const target = Number(item.metadata.amount) || 0;
  const saved = Number(item.metadata.current) || 0;
  return (
    <li className="py-2">
      <button onClick={() => open(item.id)} className="mb-1.5 flex w-full justify-between gap-3 text-left text-sm hover:underline">
        <span className="truncate">{item.title}</span>
        <span className="shrink-0 tabular-nums text-muted-foreground">{money(saved)} of {money(target)}</span>
      </button>
      <Bar value={target ? (saved / target) * 100 : 0} />
    </li>
  );
}

export function Health() {
  const { data, isLoading } = useItems({ type: "symptom,medication,event", status: "active,done" });
  const items = data?.items ?? [];
  const of = (type: string) => items.filter((i: any) => i.type === type);
  const visits = of("event").filter((e: any) => e.domain?.key === "health" && e.scheduledAt && daysFromToday(e.scheduledAt) >= 0).sort((a: any, b: any) => +new Date(a.scheduledAt) - +new Date(b.scheduledAt));
  const meds = of("medication").filter((m: any) => m.status === "active");
  const symptoms = of("symptom").sort((a: any, b: any) => +new Date(b.scheduledAt || b.createdAt) - +new Date(a.scheduledAt || a.createdAt)).slice(0, 5);
  if (isLoading) return <PanelBones rows={6} />;
  if (!visits.length && !meds.length && !symptoms.length) return null;
  return (
    <SectionCard title="Appointments, medication and symptoms">
      {visits.length > 0 && <Rows title="Coming up">{visits.slice(0, 3).map((v: any) => <Row key={v.id} item={v} note={fmtDate(v.scheduledAt, "EEE d MMM, HH:mm")} />)}</Rows>}
      {meds.length > 0 && <Rows title="Medication">{meds.map((m: any) => <Row key={m.id} item={m} note={[m.metadata?.dose, m.metadata?.frequency].filter(Boolean).join(", ")} />)}</Rows>}
      {symptoms.length > 0 && (
        <Rows title="Recent symptoms">
          {symptoms.map((s: any) => {
            const level = Number(s.metadata?.severity) || 0;
            return (
              <Row
                key={s.id}
                item={s}
                note={smartDate(s.scheduledAt || s.createdAt)}
                end={level > 0 && (
                  <span role="img" aria-label={`Severity ${level} of 5`} className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => <span key={n} className={cn("h-3.5 w-1.5 rounded-[2px]", n <= level ? "bg-destructive" : "bg-muted")} />)}
                  </span>
                )}
              />
            );
          })}
        </Rows>
      )}
    </SectionCard>
  );
}
