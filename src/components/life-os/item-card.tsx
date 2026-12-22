"use client";

import { cn } from "@/lib/utils";
import { Icon } from "./icon";
import { ITEM_TYPE_MAP, DOMAIN_MAP, PRIORITY_META } from "@/lib/constants";
import { smartDate, dateColor } from "@/lib/dates";
import { useComplete } from "@/lib/complete";
import { useLifeOS } from "@/store/life-os";

interface ItemCardProps {
  item: any;
  onClick?: () => void;
  showProject?: boolean;
  className?: string;
}

export function CheckButton({ item }: { item: any }) {
  const { setDone, isPending } = useComplete();
  const done = item.status === "done";
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={`Done: ${item.title}`}
      disabled={isPending}
      onClick={(e) => {
        e.stopPropagation();
        setDone(item, !done);
      }}
      className="group/check -m-2.5 flex shrink-0 p-2.5"
    >
      <span
        className={cn(
          "flex size-[18px] items-center justify-center rounded-[5px] border-[1.5px]",
          done ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/60 group-hover/check:border-primary group-hover/check:bg-accent",
        )}
      >
        {done && <Icon name="Check" className="h-3 w-3" strokeWidth={3.5} />}
      </span>
    </button>
  );
}

export function ItemCard({ item, onClick, showProject, className }: ItemCardProps) {
  const openItemDetail = useLifeOS((s) => s.openItemDetail);
  const type = ITEM_TYPE_MAP[item.type] || { icon: "Circle", color: "#7d8580", name: item.type };
  const domain = DOMAIN_MAP[item.domain?.key];
  const done = item.status === "done";
  const date = item.dueDate || item.scheduledAt;
  const priority = item.priority > 0 ? PRIORITY_META[item.priority] : null;
  const amount = item.metadata?.amount;

  return (
    <div className={cn("relative flex items-start gap-3 rounded-lg border border-border bg-card p-3 hover:border-input", done && "text-muted-foreground", className)}>
      <div className="relative z-10 flex pt-0.5">
        {type.completable ? <CheckButton item={item} /> : <Icon name={type.icon} className="mt-px h-[18px] w-[18px]" style={{ color: type.color }} />}
      </div>
      <div className="min-w-0 flex-1">
        {/* The button covers the card, so the whole row opens the item. */}
        <button
          type="button"
          onClick={onClick ?? (() => openItemDetail(item.id))}
          className={cn("block w-full text-left text-sm font-medium break-words after:absolute after:inset-0 after:rounded-lg", done && "line-through")}
        >
          {item.title}
        </button>
        {item.content && item.type !== "task" && <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{item.content}</p>}
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground empty:hidden">
          {date && (
            <span className={cn("inline-flex items-center gap-1", !done && item.dueDate && type.completable && dateColor(date))}>
              {item.metadata?.recurring && item.metadata.recurring !== "one-time" && <Icon name="Repeat" className="h-3 w-3" aria-label="Repeats" />}
              {smartDate(date)}
            </span>
          )}
          {priority && <span className="inline-flex items-center gap-1"><Icon name="Flag" className="h-3 w-3" style={{ color: priority.color }} />{priority.name}</span>}
          {domain && <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-[2px]" style={{ background: domain.color }} />{domain.short}</span>}
          {showProject && item.project && <span className="inline-flex items-center gap-1"><Icon name="Folder" className="h-3 w-3" style={{ color: item.project.color }} />{item.project.name}</span>}
          {item.tags?.slice(0, 3).map((t: any) => <span key={t.tag.id}>#{t.tag.name}</span>)}
          {amount != null && <span className={cn("font-medium tabular-nums", item.metadata.kind === "income" ? "text-primary" : "text-foreground")}>{item.metadata.kind === "income" ? "+" : ""}${Number(amount).toLocaleString()}</span>}
          {item.metadata?.rating > 0 && <span className="inline-flex items-center gap-0.5"><Icon name="Star" className="h-3 w-3 fill-now-fill text-now-fill" />{item.metadata.rating}</span>}
        </div>
      </div>
    </div>
  );
}
