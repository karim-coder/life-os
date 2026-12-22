"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useGraph } from "@/lib/hooks";
import { DOMAINS } from "@/lib/constants";
import { layoutGraph, type GraphEdge, type GraphNode } from "@/lib/graph-layout";
import { cn } from "@/lib/utils";
import { useLifeOS } from "@/store/life-os";
import { Button } from "@/components/ui/button";
import { Icon } from "../icon";
import { EmptyState, FilterChip, PageHeader } from "../layout";
import { SkeletonBody } from "../skeletons";

const clamp = (z: number) => Math.min(4, Math.max(0.5, z));
const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function GraphView() {
  const { openItemDetail, openProject } = useLifeOS();
  const { data, isLoading } = useGraph({ limit: "150" });
  const [only, setOnly] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [loose, setLoose] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const allNodes: GraphNode[] = useMemo(() => data?.nodes ?? [], [data]);
  const allEdges: GraphEdge[] = useMemo(() => data?.edges ?? [], [data]);
  const linked = useMemo(() => new Set(allEdges.flatMap((e) => [e.source, e.target])), [allEdges]);
  const looseCount = allNodes.filter((n) => !linked.has(n.id)).length;

  const { nodes, box, edges, byId } = useMemo(() => {
    const shown = allNodes.filter((n) => (loose || linked.has(n.id)) && (n.kind === "project" || !only.size || only.has(n.domain ?? "")));
    const ids = new Set(shown.map((n) => n.id));
    const edges = allEdges.filter((e) => ids.has(e.source) && ids.has(e.target));
    const { nodes, box } = layoutGraph(shown, edges);
    return { nodes, box, edges, byId: new Map(nodes.map((n) => [n.id, n])) };
  }, [allNodes, allEdges, linked, loose, only]);

  const near = useMemo(() => focus && new Set([focus, ...edges.filter((e) => e.source === focus || e.target === focus).flatMap((e) => [e.source, e.target])]), [focus, edges]);
  const q = query.trim().toLowerCase();
  const dim = (n: GraphNode) => (near ? !near.has(n.id) : !!q && !n.title.toLowerCase().includes(q));

  const zoomBy = (f: number) => setView((v) => ({ ...v, zoom: clamp(v.zoom * f) }));
  // React cannot cancel a wheel event, and plain scrolling should still move the page.
  const ready = nodes.length > 0;
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setView((v) => ({ ...v, zoom: clamp(v.zoom * Math.exp(-e.deltaY * 0.01)) }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [ready]);

  const open = (n: GraphNode) => (n.kind === "project" ? openProject(n.id) : openItemDetail(n.id));
  const w = box.w / view.zoom;
  const h = box.h / view.zoom;
  const viewBox = `${box.x + (box.w - w) / 2 - view.x} ${box.y + (box.h - h) / 2 - view.y} ${w} ${h}`;

  return (
    <div className="space-y-5">
      <PageHeader title="Connections" subtitle="How your items and projects link up. Add links from any item." />
      <div className="flex flex-wrap items-center gap-1.5">
        <label className="mr-2 flex h-8 items-center gap-2 rounded-md border border-input px-2.5 focus-within:border-ring">
          <Icon name="Search" className="text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find on the map" className="w-36 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm" />
        </label>
        {DOMAINS.filter((d) => allNodes.some((n) => n.domain === d.key)).map((d) => (
          <FilterChip key={d.key} color={d.color} on={only.has(d.key)} onClick={() => setOnly((s) => { const n = new Set(s); if (!n.delete(d.key)) n.add(d.key); return n; })}>{d.short}</FilterChip>
        ))}
        {looseCount > 0 && (
          <label className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" className="size-4 accent-primary" checked={loose} onChange={(e) => setLoose(e.target.checked)} /> Show {looseCount} without links
          </label>
        )}
      </div>

      {isLoading ? <SkeletonBody view="graph" /> : !ready ? (
        <EmptyState icon="Network" title="Nothing linked yet" description="Open any item and link it to another, or put tasks in a project. They show up here as a map." />
      ) : (
        <div className="relative h-[66vh] min-h-[420px] overflow-hidden rounded-lg border border-border bg-card">
          <svg
            ref={svg}
            viewBox={viewBox}
            className="size-full cursor-grab touch-none select-none active:cursor-grabbing"
            onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || !e.buttons) return;
              const scale = svg.current!.getScreenCTM()!.a;
              const dx = e.clientX - d.x, dy = e.clientY - d.y;
              if (!d.moved && Math.hypot(dx, dy) < 4) return;
              drag.current = { x: e.clientX, y: e.clientY, moved: true };
              setView((v) => ({ ...v, x: v.x + dx / scale, y: v.y + dy / scale }));
            }}
          >
            {edges.map((e) => {
              const a = byId.get(e.source)!, b = byId.get(e.target)!;
              const on = near ? e.source === focus || e.target === focus : false;
              return <line key={e.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={on ? "var(--foreground)" : "var(--muted-foreground)"} strokeOpacity={near && !on ? 0.12 : on ? 0.8 : 0.4} strokeWidth={e.kind === "link" ? 2 : 1} strokeDasharray={e.kind === "project" ? "3 4" : undefined} />;
            })}
            {nodes.map((n) => {
              const label = n.kind === "project" || focus === n.id || (q && !dim(n)) || view.zoom >= 1.6;
              return (
                <g
                  key={n.id}
                  role="button"
                  tabIndex={0}
                  aria-label={n.title}
                  transform={`translate(${n.x} ${n.y})`}
                  className="cursor-pointer outline-none"
                  opacity={dim(n) ? 0.2 : 1}
                  onPointerEnter={() => setFocus(n.id)}
                  onPointerLeave={() => setFocus(null)}
                  onFocus={() => setFocus(n.id)}
                  onBlur={() => setFocus(null)}
                  onClick={() => { if (!drag.current?.moved) open(n); }}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(n); } }}
                >
                  <circle r={n.size + 6} fill="transparent" />
                  {focus === n.id && (n.kind === "project" ? <rect x={-n.size - 4} y={-n.size - 4} width={n.size * 2 + 8} height={n.size * 2 + 8} rx={8} fill="none" stroke="var(--ring)" strokeWidth={2} /> : <circle r={n.size + 4} fill="none" stroke="var(--ring)" strokeWidth={2} />)}
                  {n.kind === "project" ? <rect x={-n.size} y={-n.size} width={n.size * 2} height={n.size * 2} rx={5} fill={n.color} /> : <circle r={n.size} fill={n.status === "done" ? "var(--card)" : n.color} stroke={n.status === "done" ? n.color : "var(--card)"} strokeWidth={2} />}
                  {label && <text y={n.size + 15} textAnchor="middle" className={cn("pointer-events-none fill-foreground text-[12px]", n.kind === "project" && "font-semibold")} stroke="var(--card)" strokeWidth={4} paintOrder="stroke">{short(n.title, focus === n.id ? 60 : 24)}</text>}
                </g>
              );
            })}
          </svg>
          <p className="pointer-events-none absolute bottom-3 left-4 hidden text-xs text-muted-foreground sm:block">Squares are projects. Hollow circles are done. Drag to move around.</p>
          <div className="absolute bottom-3 right-3 flex gap-1">
            <Button size="icon" variant="outline" className="size-9 bg-card" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.3)}><Icon name="Minus" /></Button>
            <Button size="icon" variant="outline" className="size-9 bg-card" aria-label="Zoom in" onClick={() => zoomBy(1.3)}><Icon name="Plus" /></Button>
            <Button size="icon" variant="outline" className="size-9 bg-card" aria-label="Show everything" onClick={() => setView({ x: 0, y: 0, zoom: 1 })}><Icon name="Maximize" /></Button>
          </div>
        </div>
      )}
    </div>
  );
}
