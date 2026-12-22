"use client";

import { useState } from "react";
import { DOMAINS, type DomainKey } from "@/lib/constants";
import { hue } from "@/lib/site-colors";
import { cn } from "@/lib/utils";

const TAU = Math.PI * 2;
const at = (r: number, a: number) => `${(50 + r * Math.sin(a)).toFixed(2)} ${(50 - r * Math.cos(a)).toFixed(2)}`;

/** One slice of the wheel, with a gap of constant width on both sides. */
export function slice(i: number, inner: number, outer: number, gap: number) {
  const step = TAU / DOMAINS.length;
  const a = i * step;
  const b = a + step;
  const o = gap / 2 / outer;
  const n = gap / 2 / inner;
  return `M${at(inner, a + n)}L${at(outer, a + o)}A${outer} ${outer} 0 0 1 ${at(outer, b - o)}L${at(inner, b - n)}A${inner} ${inner} 0 0 0 ${at(inner, a + n)}Z`;
}

/** The mark: eight parts of a life, one wheel. */
export function Logo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {DOMAINS.map((d, i) => <path key={d.key} d={slice(i, 17, 48, 6)} fill={d.color} />)}
    </svg>
  );
}

/**
 * How much of what you keep belongs to each part of life. Slice length is the
 * item count on a square-root scale, so area (not just reach) follows the number.
 */
export function LifeWheel({
  counts,
  onSelect,
  className,
  vivid,
}: {
  counts: Partial<Record<DomainKey, number>>;
  onSelect?: (key: DomainKey) => void;
  className?: string;
  /** Use the brighter colours of the public pages. */
  vivid?: boolean;
}) {
  const [active, setActive] = useState<DomainKey | null>(null);
  const max = Math.max(1, ...DOMAINS.map((d) => counts[d.key] ?? 0));
  const total = DOMAINS.reduce((s, d) => s + (counts[d.key] ?? 0), 0);
  const shown = DOMAINS.find((d) => d.key === active);
  const IN = 17;

  return (
    <div className={className}>
      <svg viewBox="0 0 100 100" className="mx-auto block w-full max-w-60" role="img" aria-label={`Items by life domain: ${DOMAINS.map((d) => `${d.name} ${counts[d.key] ?? 0}`).join(", ")}`}>
        {DOMAINS.map((d, i) => {
          const n = counts[d.key] ?? 0;
          const outer = n ? Math.sqrt(IN ** 2 + ((n / max) * (48 ** 2 - IN ** 2))) : 0;
          return (
            <g
              key={d.key}
              onMouseEnter={() => setActive(d.key)}
              onMouseLeave={() => setActive(null)}
              onClick={() => onSelect?.(d.key)}
              className={cn(vivid && "vivid", onSelect && "cursor-pointer")}
              style={vivid ? hue(d.key) : undefined}
              opacity={active && active !== d.key ? 0.35 : 1}
            >
              <path d={slice(i, IN, 48, 1.6)} fill="var(--muted)" />
              {n > 0 && <path d={slice(i, IN, Math.max(outer, IN + 2), 1.6)} fill={vivid ? "var(--vivid)" : d.color} />}
            </g>
          );
        })}
        <text x="50" y="50.5" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--foreground)" style={{ fontFamily: "var(--font-display)" }}>
          {shown ? counts[shown.key] ?? 0 : total}
        </text>
        <text x="50" y="56.5" textAnchor="middle" fontSize="4.4" fill="var(--muted-foreground)">{shown?.short ?? "items"}</text>
      </svg>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-0.5 text-sm">
        {DOMAINS.map((d) => (
          <li key={d.key}>
            <button
              type="button"
              disabled={!onSelect}
              onClick={() => onSelect?.(d.key)}
              onMouseEnter={() => setActive(d.key)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(d.key)}
              onBlur={() => setActive(null)}
              className="flex w-full items-center gap-2 rounded px-1 py-1 text-left hover:bg-accent disabled:hover:bg-transparent"
            >
              <span className={cn("size-2.5 shrink-0 rounded-[3px]", vivid && "vivid")} style={vivid ? { ...hue(d.key), background: "var(--vivid)" } : { background: d.color }} />
              <span className="flex-1 truncate">{d.short}</span>
              <span className="tabular-nums text-muted-foreground">{counts[d.key] ?? 0}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
