import { useUpdateItem } from "./hooks";
import { fmtDate, onDay } from "./dates";
import { notify, toast } from "./toast";

const FIELD = { due: "dueDate", scheduled: "scheduledAt", start: "startDate" } as const;
export type CalendarEntry = { id: string; title: string; _dateField: keyof typeof FIELD; [key: string]: any };

/** Moves a calendar entry to another day, keeps its time, and offers a way back. */
export function useReschedule() {
  const update = useUpdateItem();
  return async (entry: CalendarEntry, day: Date) => {
    const field = FIELD[entry._dateField];
    const before = entry[field];
    const fail = (e: unknown) => notify.error(e instanceof Error ? e.message : "Could not move that");
    try {
      await update.mutateAsync({ id: entry.id, [field]: onDay(day, before) });
      toast.success(`Moved to ${fmtDate(day, "EEEE d MMMM")}`, {
        description: entry.title,
        action: { label: "Undo", onClick: () => update.mutateAsync({ id: entry.id, [field]: before }).catch(fail) },
      });
    } catch (e) {
      fail(e);
    }
  };
}
