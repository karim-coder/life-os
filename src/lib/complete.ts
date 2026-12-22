"use client";

import { useUpdateItem } from "./hooks";
import { smartDate } from "./dates";
import { toast, notify } from "./toast";

/** Finish or reopen an item, confirming only once it is saved, with an undo. */
export function useComplete() {
  const update = useUpdateItem();
  const setDone = async (item: { id: string; title: string }, done: boolean) => {
    try {
      const saved = await update.mutateAsync({ id: item.id, status: done ? "done" : "active" });
      if (!done) return void toast.success("Reopened", { description: item.title });
      toast.success("Done", {
        description: saved.next ? `${item.title}. Next one: ${smartDate(saved.next.dueDate)}` : item.title,
        action: { label: "Undo", onClick: () => setDone(item, false) },
      });
    } catch (e) {
      notify.error(e instanceof Error ? e.message : "Could not save that");
    }
  };
  return { setDone, isPending: update.isPending };
}
