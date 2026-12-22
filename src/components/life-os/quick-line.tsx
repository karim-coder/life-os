"use client";

import { useState } from "react";
import { parseQuick } from "@/lib/quick-parse";
import { useCreateItem } from "@/lib/hooks";
import { PRIORITY_META } from "@/lib/constants";
import { notify } from "@/lib/toast";
import { format, isSameYear } from "date-fns";
import { Icon } from "./icon";

export function quickFields(text: string) {
  const { recurring, dueDate, ...rest } = parseQuick(text);
  return { ...rest, dueDate: dueDate?.toISOString() ?? null, ...(recurring ? { metadata: { recurring } } : {}) };
}

/** Shows what was understood while you type, so nothing is set by surprise. */
export function QuickPreview({ text }: { text: string }) {
  const { dueDate, priority, tagNames, recurring } = parseQuick(text);
  if (!dueDate && !priority && !tagNames.length) return null;
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm" aria-live="polite">
      {dueDate && (
        <span className="inline-flex items-center gap-1.5 text-now">
          <Icon name="CalendarClock" className="h-3.5 w-3.5" />
          {format(dueDate, isSameYear(dueDate, new Date()) ? "EEE d MMM, HH:mm" : "EEE d MMM yyyy, HH:mm")}
        </span>
      )}
      {recurring && <span className="inline-flex items-center gap-1.5"><Icon name="Repeat" className="h-3.5 w-3.5" />{recurring === "weekdays" ? "Every weekday" : `Repeats ${recurring}`}</span>}
      {priority > 0 && <span className="inline-flex items-center gap-1.5"><Icon name="Flag" className="h-3.5 w-3.5" style={{ color: PRIORITY_META[priority].color }} />{PRIORITY_META[priority].name}</span>}
      {tagNames.map((t) => <span key={t} className="text-muted-foreground">#{t}</span>)}
    </span>
  );
}

/** One-line task entry that sits at the top of a list. */
export function QuickLine({ defaults, placeholder = "Add a task, like “Call Sam friday at 3pm !high”" }: { defaults?: Record<string, unknown>; placeholder?: string }) {
  const [text, setText] = useState("");
  const create = useCreateItem();
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim() || create.isPending) return;
        try {
          const fields = quickFields(text);
          await create.mutateAsync({ type: "task", status: "active", ...defaults, ...fields, dueDate: fields.dueDate ?? defaults?.dueDate ?? null });
          setText("");
        } catch (err) {
          notify.error(err instanceof Error ? err.message : "Could not add that");
        }
      }}
    >
      <label className="flex items-center gap-2.5 rounded-lg border border-input bg-background px-3 focus-within:border-ring">
        <Icon name="Plus" className="shrink-0 text-muted-foreground" />
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label="Add a task" className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm" />
        {text.trim() && <button type="submit" className="text-sm font-medium text-primary">Add</button>}
      </label>
      {text && <div className="px-3 pt-1.5"><QuickPreview text={text} /></div>}
    </form>
  );
}
