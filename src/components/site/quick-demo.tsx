"use client";

import { useState, useSyncExternalStore } from "react";
import { QuickPreview } from "@/components/life-os/quick-line";
import { parseQuick } from "@/lib/quick-parse";

const EXAMPLES = ["Call Sam friday at 3pm !high", "Water the plants every week #home", "Renew passport 12 march 9am"];

/** The app's own quick-add parser, running on the public page. */
export function QuickDemo() {
  const [text, setText] = useState(EXAMPLES[0]);
  // Dates depend on the visitor's clock, so they are worked out in the browser only.
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const title = mounted ? parseQuick(text).title : "";

  return (
    <div>
      <label htmlFor="quick-demo" className="text-sm font-medium">Try it here</label>
      <input
        id="quick-demo"
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoComplete="off"
        className="mt-2 h-14 w-full rounded-lg border border-input bg-card px-4 text-lg outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
      />
      <div className="mt-4 min-h-16 rounded-lg border border-border bg-card px-4 py-3" aria-live="polite">
        <p className="min-h-6 font-medium">{title}</p>
        <div className="mt-1 min-h-5">{mounted && <QuickPreview text={text} />}</div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {EXAMPLES.map((e) => (
          <button key={e} type="button" onClick={() => setText(e)} aria-pressed={text === e} className="rounded-md border border-border px-3 py-1.5 text-left text-sm text-muted-foreground hover:bg-accent hover:text-foreground aria-pressed:border-primary aria-pressed:text-foreground">
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}
