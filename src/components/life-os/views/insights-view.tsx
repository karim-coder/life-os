"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { downloadCSV, useInsights } from "@/lib/hooks";
import { fmtDate, smartDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { useLifeOS } from "@/store/life-os";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Icon } from "../icon";
import { MoneySummary } from "../panels";
import { EmptyState, PageHeader, SectionCard } from "../layout";
import { MOODS } from "../mood-check-in";

const day = (d: string) => fmtDate(d, "d MMM");
const axis = { tick: { fontSize: 12, fill: "var(--muted-foreground)" }, tickLine: false, axisLine: false };

type Series = { key: string; name: string; color: string };
const MOOD: Series[] = [{ key: "mood", name: "Mood", color: "#6c5bc5" }, { key: "energy", name: "Energy", color: "#b37601" }];
const ACTIVITY: Series[] = [{ key: "completed", name: "Finished", color: "#2ca962" }, { key: "created", name: "Added", color: "#3c77cc" }];

export function InsightsView() {
  const { data } = useInsights();
  const openProject = useLifeOS((s) => s.openProject);

  return (
    <div className="space-y-6" aria-busy={!data}>
      <PageHeader
        title="Insights"
        subtitle="The last 30 days, from what you logged."
        actions={
          <Popover>
            <PopoverTrigger asChild><Button variant="outline" size="sm"><Icon name="Download" /> Export CSV</Button></PopoverTrigger>
            <PopoverContent align="end" className="w-48 p-1">
              {([["items", "All items"], ["reviews", "Reviews and mood"], ["finance", "Money"]] as const).map(([type, name]) => (
                <button key={type} onClick={() => downloadCSV(type)} className="block w-full rounded px-2.5 py-1.5 text-left text-sm hover:bg-accent">{name}</button>
              ))}
            </PopoverContent>
          </Popover>
        }
      />
      {!data ? (
        <div className="grid gap-6 lg:grid-cols-2 lg:[&>*]:min-w-0">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-72 rounded-lg" />)}</div>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2 lg:[&>*]:min-w-0">
          <SectionCard title="Mood and energy">
            {data.moodTrend.length < 2 ? (
              <EmptyState icon="Smile" title="Not enough check-ins yet" description="Check in on Today for a couple of days and your trend starts here." />
            ) : (
              <Chart series={MOOD} rows={data.moodTrend}>
                <LineChart data={data.moodTrend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} accessibilityLayer>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="date" tickFormatter={day} minTickGap={28} {...axis} />
                  <YAxis domain={[1, 5]} ticks={[1, 3, 5]} width={44} tickFormatter={(v) => MOODS[v - 1].label} {...axis} />
                  <Tooltip content={<Tip series={MOOD} />} cursor={{ stroke: "var(--input)" }} />
                  {MOOD.map((s) => <Line key={s.key} dataKey={s.key} stroke={s.color} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }} connectNulls isAnimationActive={false} />)}
                </LineChart>
              </Chart>
            )}
          </SectionCard>

          <SectionCard title="Added and finished">
            <Chart series={ACTIVITY} rows={data.dailyActivity}>
              <BarChart data={data.dailyActivity} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={1} barCategoryGap="20%" accessibilityLayer>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="date" tickFormatter={day} minTickGap={28} {...axis} />
                <YAxis allowDecimals={false} width={28} {...axis} />
                <Tooltip content={<Tip series={ACTIVITY} />} cursor={{ fill: "var(--accent)" }} />
                {ACTIVITY.map((s) => <Bar key={s.key} dataKey={s.key} fill={s.color} radius={[2, 2, 0, 0]} isAnimationActive={false} />)}
              </BarChart>
            </Chart>
          </SectionCard>

          {data.patterns.length > 0 && (
            <SectionCard title="Habits and mood">
              <p className="-mt-1 mb-3 text-sm text-muted-foreground">Your average mood out of 5 on days with and without each habit, over 90 days. A pattern, not proof.</p>
              <table className="w-full text-sm">
                <thead><tr className="text-left text-muted-foreground"><th className="pb-1.5 font-normal">Habit</th><th className="pb-1.5 text-right font-normal">With</th><th className="pb-1.5 text-right font-normal">Without</th><th className="pb-1.5 text-right font-normal">Change</th></tr></thead>
                <tbody className="divide-y divide-border">
                  {data.patterns.map((p: any) => {
                    const change = Math.round((p.with - p.without) * 10) / 10;
                    return (
                      <tr key={p.id} className="tabular-nums">
                        <th scope="row" className="py-2 pr-3 text-left font-medium">{p.title}</th>
                        <td className="py-2 text-right" title={`${p.daysWith} days`}>{p.with.toFixed(1)}</td>
                        <td className="py-2 text-right" title={`${p.daysWithout} days`}>{p.without.toFixed(1)}</td>
                        <td className={cn("py-2 text-right font-medium", change > 0 && "text-primary", change < 0 && "text-destructive")}>{change > 0 ? "+" : change < 0 ? "−" : ""}{Math.abs(change).toFixed(1)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </SectionCard>
          )}

          {data.habitMatrix.length > 0 && (
            <SectionCard title="Habits, last 14 days">
              <ul className="space-y-3">
                {data.habitMatrix.map((h: any) => (
                  <li key={h.id} className="flex items-center gap-3 text-sm">
                    <span className="w-28 shrink-0 truncate sm:w-36">{h.title}</span>
                    <span className="flex flex-1 gap-1" aria-hidden="true">
                      {h.days.map((d: any) => <span key={d.date} title={`${day(d.date)}: ${d.done ? "done" : "not done"}`} className={cn("h-5 flex-1 rounded-[3px]", d.done ? "bg-primary" : "bg-muted")} />)}
                    </span>
                    <span className="w-10 text-right tabular-nums text-muted-foreground">{h.consistency}%</span>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}

          {(data.finance.income > 0 || data.finance.expenses > 0) && <SectionCard title="Money in a typical month"><MoneySummary finance={data.finance} /></SectionCard>}

          {data.projectHealth.length > 0 && (
            <SectionCard title="Projects">
              <ul className="divide-y divide-border">
                {data.projectHealth.map((p: any) => (
                  <li key={p.id}>
                    <button onClick={() => openProject(p.id)} className="block w-full py-2.5 text-left">
                      <span className="mb-1.5 flex justify-between gap-3 text-sm">
                        <span className="truncate">{p.name}</span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">{p.done} of {p.total} tasks</span>
                      </span>
                      <span className="block h-1.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full" style={{ width: `${p.progress}%`, background: p.color }} /></span>
                      {(p.overdue > 0 || p.targetDate) && (
                        <span className="mt-1.5 flex gap-3 text-xs text-muted-foreground">
                          {p.overdue > 0 && <span className="text-destructive">{p.overdue} overdue</span>}
                          {p.targetDate && <span>Target: {smartDate(p.targetDate)}</span>}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}
        </div>
      )}
    </div>
  );
}

function Key({ color }: { color: string }) {
  return <span className="size-2.5 rounded-[3px]" style={{ background: color }} />;
}

/** A chart with its legend and the same numbers as a table. */
function Chart({ series, rows, children }: { series: Series[]; rows: any[]; children: React.ReactElement }) {
  return (
    <>
      <div className="mb-2 flex gap-4 text-sm text-muted-foreground">{series.map((s) => <span key={s.key} className="flex items-center gap-1.5"><Key color={s.color} />{s.name}</span>)}</div>
      <ResponsiveContainer width="100%" height={220}>{children}</ResponsiveContainer>
      <details className="mt-3 text-sm">
        <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">Show as table</summary>
        <div className="mt-2 max-h-56 overflow-y-auto">
          <table className="w-full tabular-nums">
            <thead><tr className="text-left"><th className="py-1 font-medium">Day</th>{series.map((s) => <th key={s.key} className="py-1 text-right font-medium">{s.name}</th>)}</tr></thead>
            <tbody>{[...rows].reverse().map((r, i) => <tr key={i} className="border-t border-border"><td className="py-1">{day(r.date)}</td>{series.map((s) => <td key={s.key} className="py-1 text-right">{r[s.key] ?? ""}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </details>
    </>
  );
}

function Tip({ active, payload, label, series }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-sm">
      <p className="mb-1 text-muted-foreground">{fmtDate(label, "EEE d MMM")}</p>
      {series.map((s: Series) => <p key={s.key} className="flex items-center gap-2"><Key color={s.color} />{s.name}<span className="ml-auto pl-4 font-medium tabular-nums">{payload[0].payload[s.key] ?? "none"}</span></p>)}
    </div>
  );
}
