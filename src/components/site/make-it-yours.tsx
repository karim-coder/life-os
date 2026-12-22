"use client";

import { useState } from "react";
import { GitFork } from "lucide-react";
import { DOMAINS } from "@/lib/constants";
import { slice } from "@/components/life-os/life-wheel";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";

type Part = { short: string; color: string };

const PRESETS: Record<string, Part[]> = {
  "The original": DOMAINS.map(({ short, color }) => ({ short, color })),
  "A student": [
    ["Lectures", "#e8590c"], ["Friends", "#1098ad"], ["Deadlines", "#c92a2a"], ["Reading", "#4263eb"],
    ["Rent", "#2b8a3e"], ["Parties", "#d6336c"], ["Sleep", "#5f3dc4"], ["Laundry", "#868e00"],
  ].map(([short, color]) => ({ short, color })),
  "A founder": [
    ["Product", "#f08c00"], ["Customers", "#0c8599"], ["Admin", "#66740a"], ["Hiring", "#1c7ed6"],
    ["Runway", "#099268"], ["Family", "#c2255c"], ["Body", "#e03131"], ["Sanity", "#7048e8"],
  ].map(([short, color]) => ({ short, color })),
  "A band": [
    ["Songs", "#ff5c39"], ["Fans", "#00a6c0"], ["Gear", "#7a8b00"], ["Practice", "#3b6fe0"],
    ["Money", "#12a150"], ["Artwork", "#c13f8f"], ["Touring", "#d99a00"], ["Rest", "#6a4fd8"],
  ].map(([short, color]) => ({ short, color })),
};

/** White or near-black, whichever reads better on the colour. */
function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (lum + 0.05) / 0.06 > 1.05 / (lum + 0.05) ? "#101a16" : "#ffffff";
}

/** The real DOMAINS list, ready to paste over the one in lib/constants.ts. */
function toCode(parts: Part[]) {
  const rows = DOMAINS.map((d, i) => {
    const { short, color } = parts[i];
    const same = short === d.short;
    const entry = { ...d, name: same ? d.name : short, short, description: same ? d.description : "", color };
    return `  { ${Object.entries(entry).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(", ")} },`;
  });
  return `export const DOMAINS: DomainMeta[] = [\n${rows.join("\n")}\n];`;
}

export function MakeItYours({ forkUrl }: { forkUrl: string }) {
  const [parts, setParts] = useState(PRESETS["A band"]);
  const [focus, setFocus] = useState<number | null>(null);
  const set = (i: number, change: Partial<Part>) => setParts((p) => p.map((x, k) => (k === i ? { ...x, ...change } : x)));
  const preset = Object.keys(PRESETS).find((k) => PRESETS[k] === parts);

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Start from">
          {Object.keys(PRESETS).map((k) => (
            <button key={k} type="button" aria-pressed={preset === k} onClick={() => setParts(PRESETS[k])} className="rounded-full border border-white/25 px-4 py-1.5 text-sm hover:bg-white/10 aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-[#101a16]">{k}</button>
          ))}
        </div>
        <div className="overflow-hidden rounded-xl border border-white/15 bg-black/30 font-mono text-[13px] sm:text-sm">
          <p className="border-b border-white/15 px-4 py-2.5 text-white/70">src/lib/constants.ts</p>
          <div className="px-4 py-3 leading-9">
            <p className="leading-7"><span className="text-[#ff9f8f]">export const</span> DOMAINS = [</p>
            {parts.map((p, i) => (
              <div key={DOMAINS[i].key} onFocus={() => setFocus(i)} onBlur={() => setFocus(null)} onMouseEnter={() => setFocus(i)} onMouseLeave={() => setFocus(null)} className={cn("-mx-2 flex items-center gap-1 rounded px-2 pl-6", focus === i && "bg-white/10")}>
                <span className="hidden text-white/70 sm:inline">{"{ "}short: </span>
                <span className="flex text-[#9be4b4]">&quot;
                  <input aria-label={`Name of part ${i + 1}`} value={p.short} maxLength={10} spellCheck={false} onChange={(e) => set(i, { short: e.target.value })} style={{ width: `${Math.max(3, p.short.length)}ch` }} className="rounded-sm bg-transparent underline decoration-dotted decoration-white/40 underline-offset-4 outline-none focus:decoration-white focus:decoration-solid" />
                &quot;,</span>
                <span className="hidden text-white/70 sm:inline">color: </span>
                <label className="ml-auto flex cursor-pointer items-center gap-2 sm:ml-0">
                  <span className="relative size-5 rounded border border-white/40 focus-within:ring-2 focus-within:ring-white" style={{ background: p.color }}>
                    <input type="color" aria-label={`Colour of ${p.short || `part ${i + 1}`}`} value={p.color} onChange={(e) => set(i, { color: e.target.value })} className="absolute inset-0 size-full cursor-pointer opacity-0" />
                  </span>
                  <span className="text-[#ffd479]">&quot;{p.color}&quot;</span>
                </label>
                <span className="hidden text-white/70 sm:inline">{" }"},</span>
              </div>
            ))}
            <p className="leading-7">];</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a href={forkUrl} className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#101a16] hover:bg-white/90"><GitFork className="size-4" /> Fork on GitHub</a>
          <CopyButton text={toCode(parts)} label="Copy this code" className="border border-white/40 hover:bg-white/10" />
        </div>
        <p className="mt-3 text-sm text-white/70">Paste it over the same list in your fork. The menu, the wheel and the colours follow.</p>
      </div>

      <svg viewBox="0 0 100 100" role="img" aria-label={`Your wheel: ${parts.map((p) => p.short).join(", ")}`} className="mx-auto w-full max-w-md">
        {parts.map((p, i) => {
          const a = ((i + 0.5) / parts.length) * Math.PI * 2;
          return (
            <g key={DOMAINS[i].key} opacity={focus !== null && focus !== i ? 0.45 : 1} className="transition-opacity">
              <path d={slice(i, 15, 49.5, 1.2)} fill={p.color} className="transition-[fill] duration-300" />
              <text x={50 + 34 * Math.sin(a)} y={50 - 34 * Math.cos(a)} textAnchor="middle" dominantBaseline="central" fontSize={p.short.length > 8 ? 3.9 : 4.6} fontWeight="650" fill={inkOn(p.color)} style={{ fontFamily: "var(--font-display)" }}>{p.short}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
