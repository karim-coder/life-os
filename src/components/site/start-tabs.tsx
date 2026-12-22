"use client";

import { useState } from "react";
import { CopyButton } from "./copy-button";

export function StartTabs({ options }: { options: { name: string; code: string; note: string }[] }) {
  const [at, setAt] = useState(0);
  const { code, note } = options[at];
  return (
    <div>
      <div role="tablist" aria-label="Ways to run it" className="flex gap-1">
        {options.map((o, i) => (
          <button
            key={o.name}
            type="button"
            role="tab"
            id={`start-${i}`}
            aria-selected={i === at}
            aria-controls="start-panel"
            tabIndex={i === at ? 0 : -1}
            onClick={() => setAt(i)}
            onKeyDown={(e) => {
              const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
              if (!by) return;
              const next = (at + by + options.length) % options.length;
              setAt(next);
              document.getElementById(`start-${next}`)?.focus();
            }}
            className="rounded-t-lg px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground aria-selected:bg-card aria-selected:text-foreground"
          >
            {o.name}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="start-panel" aria-labelledby={`start-${at}`} className="rounded-xl rounded-tl-none bg-card p-5">
        <pre tabIndex={0} aria-label="Commands" className="overflow-x-auto pb-1 font-mono text-[13px] leading-7 sm:text-sm sm:leading-8">{code}</pre>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="max-w-sm text-sm text-muted-foreground">{note}</p>
          <CopyButton text={code} className="border border-border hover:bg-accent" />
        </div>
      </div>
    </div>
  );
}
