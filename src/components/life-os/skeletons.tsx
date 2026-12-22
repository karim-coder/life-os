import { cn } from "@/lib/utils";
import { viewName, type Place, type ViewKey } from "@/lib/routes";
import { SectionCard } from "./layout";

// Placeholders with the same outline as the page they stand in for, so nothing
// jumps when the data arrives. Each view shows its own `SkeletonBody` while it
// loads data; the shell shows `ViewSkeleton` while it loads the view itself.

const Bone = ({ className }: { className?: string }) => <div className={cn("skeleton rounded", className)} />;
const times = (n: number, make: (i: number) => React.ReactNode) => Array.from({ length: n }, (_, i) => make(i));
const WIDTHS = ["w-3/5", "w-2/5", "w-1/2", "w-2/3", "w-1/3"];

/** An ItemCard. */
export function CardBones({ className }: { className?: string }) {
  return (
    <div className={cn("flex h-[62px] gap-3 rounded-lg border border-border bg-card p-3", className)}>
      <Bone className="mt-0.5 size-[18px] shrink-0" />
      <div className="flex-1 space-y-2 pt-1"><Bone className="h-3.5 w-3/5" /><Bone className="h-3 w-2/5" /></div>
    </div>
  );
}

/** Lines of a divided list. */
export function RowBones({ rows, tall }: { rows: number; tall?: boolean }) {
  return (
    <div className="divide-y divide-border">
      {times(rows, (i) => (
        <div key={i} className={cn("flex flex-col justify-center gap-1.5", tall ? "h-[57px]" : "h-[41px]")}>
          <Bone className={cn("h-3.5", WIDTHS[i % 5])} />
          {tall && <Bone className="h-3 w-1/4" />}
        </div>
      ))}
    </div>
  );
}

/** A SectionCard whose title is not known to be needed yet. */
export function PanelBones({ rows = 3, tall = true }: { rows?: number; tall?: boolean }) {
  return <SectionCard><Bone className="mb-4 mt-1 h-4 w-32" /><RowBones rows={rows} tall={tall} /></SectionCard>;
}

export function TaskBones() {
  return [1, 3, 4].map((rows) => <div key={rows}><Bone className="mb-1 h-4 w-20" /><RowBones rows={rows} /></div>);
}

const cards = (n: number) => <div className="grid gap-2 sm:grid-cols-2">{times(n, (i) => <CardBones key={i} />)}</div>;
const headed = (n: number, i = 0) => <div key={i}><Bone className="mb-2 h-6 w-24" />{cards(n)}</div>;

export function SkeletonBody({ view }: { view: ViewKey }): React.ReactNode {
  switch (view) {
    case "inbox":
      return (
        <div className="space-y-2">
          <div className="mb-6 flex h-[53px] items-start border-b border-border pt-2.5"><Bone className="h-5 w-24" /></div>
          {times(5, (i) => <div key={i} className="flex items-center gap-3"><Bone className="size-[18px] shrink-0" /><CardBones className="flex-1" /><Bone className="h-24 w-8 shrink-0 sm:h-8 sm:w-32" /></div>)}
        </div>
      );
    case "tasks":
      return (
        <div className="grid gap-x-4 gap-y-8 md:grid-cols-2 xl:grid-cols-4">
          {times(4, (c) => <div key={c}><div className="mb-2.5 h-[33px] border-b border-border"><Bone className="h-5 w-24" /></div><div className="space-y-2">{times(4, (i) => <CardBones key={i} className="xl:h-24" />)}</div></div>)}
        </div>
      );
    case "calendar":
      return (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_290px]">
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="h-[37px] border-b border-border" />
            <div className="grid grid-cols-7 gap-px bg-border">{times(35, (i) => <div key={i} className="h-16 bg-card p-1.5 sm:h-[104px]"><Bone className="size-6" /></div>)}</div>
          </div>
          <PanelBones />
        </div>
      );
    case "agenda":
      return (
        <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-7">
          {times(7, (i) => <div key={i} className="bg-card p-3 lg:min-h-[420px]"><Bone className="mb-2 h-7 w-14 lg:mb-3" /><DayBones /></div>)}
        </div>
      );
    case "projects":
      return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {times(6, (i) => (
            <div key={i} className="flex h-[202px] flex-col rounded-lg border border-border bg-card p-5">
              <Bone className="size-6" /><Bone className="mt-4 h-5 w-1/2" /><Bone className="mt-3 h-3.5 w-11/12" /><Bone className="mt-2 h-3.5 w-2/3" />
              <Bone className="mt-auto h-1.5 w-full rounded-full" /><Bone className="mt-3 h-3.5 w-1/3" />
            </div>
          ))}
        </div>
      );
    case "habits":
      return (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {times(5, (i) => (
            <div key={i} className="p-4 sm:p-5">
              <div className="flex flex-wrap justify-between gap-x-6 gap-y-3"><div className="h-[52px] w-72 max-w-full space-y-2.5 pt-1"><Bone className="h-5 w-32" /><Bone className="h-3.5 w-full" /></div><Bone className="h-[52px] w-[304px] max-w-full" /></div>
              <Bone className="mt-8 h-[84px] xl:aspect-[53/7] xl:h-auto" />
            </div>
          ))}
        </div>
      );
    case "focus":
      return (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <SectionCard><Bone className="mx-auto h-10 w-72 max-w-full rounded-lg" /><Bone className="mx-auto my-8 aspect-square w-full max-w-80 rounded-full" /><Bone className="mx-auto h-10 w-32" /><Bone className="mx-auto mt-6 h-8 w-44" /></SectionCard>
          <div className="space-y-6"><PanelBones rows={2} /><PanelBones rows={1} /></div>
        </div>
      );
    case "sanctuary":
      return (
        <>
          <Bone className="h-[250px] rounded-lg" />
          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2"><Bone className="h-[440px] rounded-lg" /><div className="space-y-6"><PanelBones rows={2} /><PanelBones rows={4} /></div></div>
        </>
      );
    case "reviews":
      return (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {times(9, (i) => <div key={i} className="flex h-[69px] items-center gap-4 px-4 sm:px-5"><Bone className="size-6 shrink-0" /><div className="flex-1 space-y-2"><Bone className="h-3.5 w-36" /><Bone className={cn("h-3.5", WIDTHS[i % 5])} /></div></div>)}
        </div>
      );
    case "insights":
      return (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2">
          {times(6, (i) => <SectionCard key={i}><Bone className="mb-4 mt-1 h-4 w-40" /><Bone className="h-[260px]" /></SectionCard>)}
        </div>
      );
    case "graph":
      return <Bone className="h-[66vh] min-h-[420px] rounded-lg" />;
    case "all":
      return <><Bone className="h-5 w-20" />{cards(16)}</>;
    case "journal":
      return (
        <div className="mx-auto max-w-3xl">
          <Bone className="mb-8 h-8 w-28" /><Bone className="h-9 w-2/3 sm:h-10" /><Bone className="mt-3 h-8 w-80 max-w-full" />
          <Bone className="mt-6 h-[calc(50vh+3rem)] rounded-lg" />
        </div>
      );
    case "settings":
      return times(4, (i) => <PanelBones key={i} rows={i === 2 ? 2 : 4} />);
    case "dashboard":
      return (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-6"><SectionCard><Bone className="mb-4 mt-1 h-4 w-20" /><Bone className="h-[42px] rounded-lg" /><div className="mt-4 space-y-5"><TaskBones /></div></SectionCard><PanelBones rows={5} tall={false} /><PanelBones rows={3} /></div>
          <div className="space-y-6"><SectionCard><Bone className="mb-4 mt-1 h-4 w-36" /><Bone className="mx-auto aspect-square w-56 max-w-full rounded-full" /><Bone className="mt-5 h-24" /></SectionCard><PanelBones rows={4} /></div>
        </div>
      );
    default: // a life domain
      return <><div className="flex gap-1.5">{times(4, (i) => <Bone key={i} className="h-8 w-20 rounded-md" />)}</div>{headed(4, 0)}{headed(2, 1)}</>;
  }
}

/** Two entries of a day in the week view. */
export function DayBones() {
  return <div className="space-y-1.5"><Bone className="h-[62px] rounded-md" /><Bone className="h-[62px] rounded-md" /></div>;
}

export function ProjectBones() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div><Bone className="mb-3 h-5 w-20" /><Bone className="h-9 w-64 max-w-full" /><Bone className="mt-2 h-6 w-96 max-w-full" /><Bone className="mt-6 h-1.5 rounded-full" /><Bone className="mt-3 h-4 w-60" /></div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2"><SectionCard><Bone className="mb-4 h-6 w-20" /><Bone className="mb-4 h-[42px] rounded-lg" /><div className="space-y-2">{times(6, (i) => <CardBones key={i} />)}</div></SectionCard></div>
        <PanelBones rows={3} />
      </div>
    </div>
  );
}

const DOMAIN_PANELS: Partial<Record<ViewKey, number>> = { network: 1, growth: 1, health: 1, wealth: 2 };

/** A whole page, before its code has arrived. */
export function ViewSkeleton({ view, selectedProjectId }: Pick<Place, "view" | "selectedProjectId">) {
  if (view === "projects" && selectedProjectId) return <ProjectBones />;
  if (view === "journal") return <SkeletonBody view={view} />;
  const domain = !["dashboard", "inbox", "tasks", "calendar", "agenda", "projects", "habits", "focus", "sanctuary", "reviews", "insights", "graph", "all", "settings"].includes(view);
  const dated = view === "dashboard" || view === "calendar" || view === "agenda"; // titled with today's date
  return (
    <div className={cn("space-y-6", view === "dashboard" && "lg:space-y-8", view === "settings" && "max-w-3xl")} aria-busy="true" aria-label="Loading">
      {view === "dashboard" ? (
        <div><Bone className="h-10 w-80 max-w-full sm:h-12" /><Bone className="mt-2 h-6 w-64 max-w-full" /></div>
      ) : (
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            {dated ? <Bone className="h-8 w-56 sm:h-9" /> : <h1 className="text-2xl font-semibold sm:text-3xl">{viewName(view)}</h1>}
            <Bone className="mt-1 h-5 w-72 max-w-full" />
          </div>
          {!["graph", "inbox", "settings"].includes(view) && <Bone className="h-8 w-32 rounded-md" />}
        </div>
      )}
      {(domain || view === "inbox" || view === "tasks") && <Bone className="h-[42px] rounded-lg" />}
      {view === "reviews" && <Bone className="h-9 w-44 rounded-lg" />}
      {(view === "graph" || view === "all") && <Bone className="h-8 w-full max-w-xl rounded-md" />}
      {DOMAIN_PANELS[view] && <div className={cn("grid items-start gap-6", DOMAIN_PANELS[view] === 2 && "lg:grid-cols-2")}>{times(DOMAIN_PANELS[view], (i) => <PanelBones key={i} />)}</div>}
      <SkeletonBody view={view} />
    </div>
  );
}
